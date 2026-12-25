import {
  ACTIVITY_ACTIONS,
  LOOKUP_SAFETY,
  LOOKUP_TOOLS,
  MAX_OUTPUT_TOKENS,
  OPENING_USER_TEXT,
  MAX_REPLAY_BYTES_PER_TURN,
  MAX_SUMMARY_CHARS,
  MAX_SUMMARY_INPUT_CHARS,
  MAX_TTS_AUDIO_BYTES,
  MAX_TTS_CHARS,
  MAX_UPSTREAM_JSON_BYTES,
  MAX_SSE_BYTES,
  MAX_USER_CHARS,
  SUMMARY_PROFILE,
  buildSystemPrompt,
  collectSources,
  historyToMessages,
  isRecord,
  transcriptForSummary,
  utf8ByteLength,
} from '../shared/contract.js'
import { ApiError } from './errors.js'
import { readSse } from './sse.js'

export const MESSAGES_PATH = '/anthropic/v1/messages'
export const ASR_PATH = '/v1/tools/asr'
export const TTS_PATH = '/v1/tools/tts'

function isAbort(error, signal) {
  return signal?.aborted === true || error?.name === 'AbortError'
}

function authService(ctx) {
  return ctx.deepseekAuth ?? (typeof ctx.get === 'function' ? ctx.get('deepseekAuth') : undefined)
}

async function authorize(ctx, destination, signal) {
  const auth = authService(ctx)
  if (!auth || typeof auth.authorize !== 'function') {
    throw new ApiError(503, 'auth-unavailable', 'DeepSeek authorization is unavailable in this DSH profile.')
  }
  let authorization
  try {
    authorization = await auth.authorize({
      consumer: 'persona-call',
      accepts: ['api-key', 'account'],
      billing: 'auto',
      destination: { path: destination },
    }, signal)
  } catch (error) {
    if (isAbort(error, signal)) throw error
    throw new ApiError(503, 'auth-unavailable', 'Could not read the configured DeepSeek credential.')
  }
  if (authorization === undefined || authorization === null || typeof authorization.endpoint !== 'string' || !authorization.headers) {
    throw new ApiError(503, 'credential-missing', 'No DeepSeek account or API key is configured in DSH.')
  }
  return authorization
}

async function authorizedFetch(ctx, destination, init, signal, fetchImpl) {
  const authorization = await authorize(ctx, destination, signal)
  const headers = new Headers(authorization.headers)
  for (const [name, value] of Object.entries(init.headers ?? {})) headers.set(name, value)
  let response
  try {
    response = await fetchImpl(authorization.endpoint, {
      ...init,
      headers,
      redirect: 'error',
      signal,
    })
  } catch (error) {
    if (isAbort(error, signal)) throw error
    throw new ApiError(502, 'network', 'Could not reach the configured DeepSeek service.')
  }
  if (response.status === 401 && authorization.kind === 'account' && typeof authorization.reject === 'function') {
    try { await authorization.reject() } catch { /* The caller still receives the classified HTTP failure. */ }
  }
  return response
}

async function readLimitedBytes(response, limit) {
  if (!response.body || typeof response.body.getReader !== 'function') {
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.byteLength > limit) throw new ApiError(502, 'response-too-large', 'The DeepSeek response exceeded its size limit.')
    return buffer
  }
  const reader = response.body.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const bytes = Buffer.from(value)
      size += bytes.byteLength
      if (size > limit) {
        await reader.cancel().catch(() => {})
        throw new ApiError(502, 'response-too-large', 'The DeepSeek response exceeded its size limit.')
      }
      chunks.push(bytes)
    }
  } finally {
    reader.releaseLock?.()
  }
  return Buffer.concat(chunks, size)
}

function statusError(status, context) {
  if (status === 401 || status === 403) return new ApiError(401, 'credential-rejected', 'DeepSeek rejected the configured credential.')
  if (status === 402) return new ApiError(402, 'quota-exceeded', 'The DeepSeek account has insufficient balance.')
  if (status === 408 || status === 504) return new ApiError(504, `${context}-timeout`, 'The DeepSeek request timed out.')
  if (status === 413) return new ApiError(413, 'payload-too-large', 'The DeepSeek request was too large.')
  if (status === 429) return new ApiError(429, 'rate-limited', 'DeepSeek is rate limiting this account; try again later.')
  if (status === 503) return new ApiError(503, 'service-busy', 'The DeepSeek service is busy; try again later.')
  if (status === 400) return new ApiError(400, `${context}-rejected`, 'DeepSeek rejected the request.')
  return new ApiError(502, `${context}-failed`, `DeepSeek request failed (HTTP ${status}).`)
}

/** Check that DSH can authorize each of the three official endpoints without sending a request. */
export async function checkCredential(ctx, { signal } = {}) {
  const checks = { messages: false, asr: false, tts: false }
  for (const [key, path] of [['messages', MESSAGES_PATH], ['asr', ASR_PATH], ['tts', TTS_PATH]]) {
    try {
      await authorize(ctx, path, signal)
      checks[key] = true
    } catch (error) {
      if (isAbort(error, signal)) throw error
    }
  }
  return { credentialReady: checks.messages && checks.asr && checks.tts, checks }
}

export async function transcribeWav(ctx, wav, { signal, fetchImpl = fetch } = {}) {
  if (!Buffer.isBuffer(wav) && !(wav instanceof Uint8Array)) throw new ApiError(400, 'invalid-audio', 'Audio must be a WAV buffer.')
  const form = new FormData()
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'recording.wav')
  const response = await authorizedFetch(ctx, ASR_PATH, {
    method: 'POST',
    headers: { accept: 'application/json' },
    body: form,
  }, signal, fetchImpl)
  if (!response.ok) {
    await response.body?.cancel?.().catch(() => {})
    throw statusError(response.status, 'asr')
  }
  let payload
  try {
    payload = JSON.parse((await readLimitedBytes(response, MAX_UPSTREAM_JSON_BYTES)).toString('utf8'))
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'invalid-response', 'DeepSeek speech recognition returned an unreadable response.')
  }
  if (typeof payload?.text !== 'string') throw new ApiError(502, 'invalid-response', 'DeepSeek speech recognition returned no transcript.')
  const text = payload.text.replace(/\r\n?/gu, '\n').trim()
  if (text.length === 0) throw new ApiError(422, 'no-speech', 'No speech was recognized.')
  if (text.length > MAX_USER_CHARS) throw new ApiError(422, 'speech-too-long', 'The recognized utterance is too long.')
  return { text, durationMs: Number.isFinite(payload.duration_ms) ? payload.duration_ms : null }
}

async function modelHttpError(response) {
  if (response.status === 400) {
    let raw = ''
    try { raw = (await readLimitedBytes(response, 32 * 1024)).toString('utf8') } catch { /* classify as generic rejection */ }
    if (/content\s+exists\s+risk|content[_ ]filter|content moderation/iu.test(raw)) {
      return new ApiError(422, 'refusal', 'The model declined to process this input or answer.')
    }
    return statusError(400, 'model')
  }
  await response.body?.cancel?.().catch(() => {})
  return statusError(response.status, 'model')
}

/**
 * Send a Messages request and consume structured SSE events. Offline mode is
 * plain text only; lookup mode adds the two official server-side tools and
 * high safety checks, while preserving raw provider blocks for exact replay.
 * Token limits guard cost; they are not a 200-character gate.
 */
export async function streamReply(ctx, { profile, history, userText, lookup = false, personaContext = null, opening = false, openingContext = null }, { signal, onDelta, onActivity, fetchImpl = fetch } = {}) {
  if (typeof lookup !== 'boolean') throw new ApiError(400, 'invalid-request', 'lookup must be a boolean.')
  if (opening === true) lookup = false
  const body = {
    model: 'deepseek-flash',
    stream: true,
    thinking: { type: 'disabled' },
    max_tokens: MAX_OUTPUT_TOKENS,
    system: buildSystemPrompt(profile, lookup, personaContext, opening ? null : openingContext, opening === true),
    messages: [...historyToMessages(opening === true ? [] : history), { role: 'user', content: opening === true ? OPENING_USER_TEXT : userText }],
  }
  if (lookup) {
    body.tools = LOOKUP_TOOLS.map(tool => ({ ...tool }))
    body.safety_check = { ...LOOKUP_SAFETY }
  }
  const response = await authorizedFetch(ctx, MESSAGES_PATH, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify(body),
  }, signal, fetchImpl)
  if (!response.ok) {
    throw await modelHttpError(response)
  }
  if (!response.body) throw new ApiError(502, 'invalid-response', 'DeepSeek returned no model stream.')

  let visibleText = ''
  let stopReason = null
  let usage = null
  let seenStop = false
  const blocks = new Map()
  const clone = value => JSON.parse(JSON.stringify(value))
  try {
    for await (const event of readSse(response.body, { maxBytes: MAX_SSE_BYTES })) {
      if (signal?.aborted) throw signal.reason ?? new Error('aborted')
      if (event.event === 'ping') continue
      let data
      try { data = JSON.parse(event.data) } catch { throw new ApiError(502, 'invalid-response', 'DeepSeek sent a malformed stream event.') }
      if (event.event === 'message_start') {
        continue
      }
      if (event.event === 'content_block_start') {
        const raw = data?.content_block
        const type = raw?.type
        if (typeof data?.index !== 'number' || typeof type !== 'string' || !isRecord(raw)) {
          throw new ApiError(502, 'invalid-response', 'DeepSeek sent an incomplete content block.')
        }
        if (blocks.has(data.index)) throw new ApiError(502, 'invalid-response', 'DeepSeek reused a content block index.')
        if (!['text', 'thinking', 'redacted_thinking', 'server_tool_use', 'web_search_tool_result', 'web_fetch_tool_result'].includes(type)) {
          throw new ApiError(502, 'unexpected-content', `DeepSeek returned an unsupported ${type} block.`)
        }
        if (!lookup && !['text', 'thinking', 'redacted_thinking'].includes(type)) {
          throw new ApiError(502, 'unexpected-content', 'DeepSeek returned a tool block while lookup was disabled.')
        }
        let block
        try { block = clone(raw) } catch { throw new ApiError(502, 'invalid-response', 'DeepSeek sent an unserializable content block.') }
        if (type === 'server_tool_use') {
          if (!['deepseek_web_search', 'deepseek_read_url'].includes(block.name) || !isRecord(block.input) || !ACTIVITY_ACTIONS.includes(block.input.action)) {
            throw new ApiError(502, 'unexpected-content', 'DeepSeek returned an unsupported server tool call.')
          }
          onActivity?.(block.input.action)
        }
        blocks.set(data.index, block)
        if (type === 'text' && typeof block.text === 'string' && block.text.length > 0) {
          visibleText += block.text
          onDelta?.(block.text)
        }
        continue
      }
      if (event.event === 'content_block_delta') {
        const type = data?.delta?.type
        const block = blocks.get(data.index)
        if (!block) throw new ApiError(502, 'invalid-response', 'DeepSeek sent a delta for an unknown content block.')
        if (type === 'text_delta') {
          if (block.type !== 'text') throw new ApiError(502, 'invalid-response', 'DeepSeek sent text outside a text block.')
          if (typeof data.delta.text !== 'string') throw new ApiError(502, 'invalid-response', 'DeepSeek sent an invalid text delta.')
          if (data.delta.text.length > 0) {
            block.text = `${block.text}${data.delta.text}`
            visibleText += data.delta.text
            onDelta?.(data.delta.text)
          }
        } else if (type === 'citations_delta') {
          if (block.type !== 'text' || !isRecord(data.delta.citation)) {
            throw new ApiError(502, 'invalid-response', 'DeepSeek sent an invalid citation delta.')
          }
          if (!Array.isArray(block.citations)) block.citations = []
          block.citations.push(clone(data.delta.citation))
        } else if (type === 'thinking_delta') {
          if (block.type !== 'thinking' || typeof data.delta.thinking !== 'string') {
            throw new ApiError(502, 'invalid-response', 'DeepSeek sent an invalid thinking delta.')
          }
          block.thinking = `${typeof block.thinking === 'string' ? block.thinking : ''}${data.delta.thinking}`
        } else if (type === 'signature_delta') {
          if (block.type !== 'thinking' || typeof data.delta.signature !== 'string') {
            throw new ApiError(502, 'invalid-response', 'DeepSeek sent an invalid signature delta.')
          }
          block.signature = `${typeof block.signature === 'string' ? block.signature : ''}${data.delta.signature}`
        } else {
          throw new ApiError(502, 'unexpected-content', 'DeepSeek sent an unsupported content delta.')
        }
        continue
      }
      if (event.event === 'content_block_stop') {
        if (typeof data?.index !== 'number' || !blocks.has(data.index)) {
          throw new ApiError(502, 'invalid-response', 'DeepSeek stopped an unknown content block.')
        }
        continue
      }
      if (event.event === 'message_delta') {
        if (typeof data?.delta?.stop_reason === 'string') stopReason = data.delta.stop_reason
        if (data?.usage && typeof data.usage === 'object') usage = data.usage
        continue
      }
      if (event.event === 'message_stop') { seenStop = true; continue }
      if (event.event === 'error') {
        throw new ApiError(502, 'model-failed', 'DeepSeek ended the reply with an error.')
      }
      // Unknown future events are ignored only after we have validated the shape above.
    }
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'stream-interrupted', 'The DeepSeek model stream was interrupted.')
  }
  if (!seenStop) throw new ApiError(502, 'incomplete-response', 'The DeepSeek model stream ended before the reply was complete.')
  if (stopReason === 'refusal') throw new ApiError(422, 'refusal', 'The model declined to answer this request.')
  if (stopReason === 'max_tokens') throw new ApiError(422, 'reply-truncated', 'The reply reached the provider token ceiling and was not read aloud.')
  if (stopReason !== 'end_turn' && stopReason !== 'stop_sequence') {
    throw new ApiError(502, 'unexpected-stop', 'The model stopped for an unsupported reason.')
  }
  const orderedBlocks = [...blocks.entries()].sort((a, b) => a[0] - b[0]).map(entry => entry[1])
  if (lookup && utf8ByteLength(orderedBlocks) > MAX_REPLAY_BYTES_PER_TURN) {
    throw new ApiError(422, 'replay-too-large', 'The provider returned too much replay data for this turn.')
  }
  const text = visibleText.trim()
  if (text.length === 0) throw new ApiError(502, 'empty-reply', 'The model returned no speakable text.')
  return {
    text,
    stopReason,
    usage,
    blocks: lookup ? orderedBlocks : undefined,
    sources: lookup ? collectSources(orderedBlocks) : [],
  }
}

/** Explicit user-triggered summary of a plain saved transcript, with no tools. */
export async function summarizeCall(ctx, { personaName, messages }, { signal, fetchImpl = fetch } = {}) {
  const transcript = transcriptForSummary(messages, personaName)
  if (transcript.length > MAX_SUMMARY_INPUT_CHARS) {
    throw new ApiError(413, 'summary-too-long', 'The call transcript is too long to summarize.')
  }
  const safeTranscript = transcript.replace(/</gu, '‹').replace(/>/gu, '›')
  const result = await streamReply(ctx, {
    profile: SUMMARY_PROFILE,
    history: [],
    userText: `请总结下面这段通话记录。只输出简明客观的中文摘要，目标不超过 150 字，不添加未出现的信息。\n\n<call_transcript>\n${safeTranscript}\n</call_transcript>`,
    lookup: false,
  }, { signal, fetchImpl })
  const summary = result.text.trim()
  if (summary.length === 0 || summary.length > MAX_SUMMARY_CHARS) {
    throw new ApiError(502, 'summary-too-long', 'The generated summary exceeded the storage guard.')
  }
  return { summary }
}

/** Stream raw 24 kHz PCM as NDJSON base64 chunks via onAudio; never retries a billed request. */
export async function synthesize(ctx, { text, voice }, { signal, onAudio, fetchImpl = fetch } = {}) {
  if (typeof text !== 'string' || text.trim().length === 0 || [...text].length > MAX_TTS_CHARS) {
    throw new ApiError(400, 'invalid-speech', 'Speech text is empty or exceeds the provider guard limit.')
  }
  const response = await authorizedFetch(ctx, TTS_PATH, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'audio/pcm, application/json' },
    body: JSON.stringify({ text, voice_id: voice, format: 'pcm', filter_markdown: true }),
  }, signal, fetchImpl)
  if (!response.ok) {
    await response.body?.cancel?.().catch(() => {})
    throw statusError(response.status, 'tts')
  }
  const contentType = String(response.headers.get('content-type') ?? '').toLowerCase()
  if (contentType.includes('application/json')) {
    await readLimitedBytes(response, MAX_UPSTREAM_JSON_BYTES).catch(() => {})
    throw new ApiError(502, 'tts-failed', 'DeepSeek speech synthesis rejected the text.')
  }
  if (!response.body || typeof response.body.getReader !== 'function') {
    throw new ApiError(502, 'invalid-response', 'DeepSeek returned no speech stream.')
  }
  const reader = response.body.getReader()
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      bytes += value.byteLength
      if (bytes > MAX_TTS_AUDIO_BYTES) {
        await reader.cancel().catch(() => {})
        throw new ApiError(502, 'tts-output-too-large', 'The synthesized audio exceeded its size limit.')
      }
      onAudio?.(Buffer.from(value))
    }
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof ApiError) throw error
    throw new ApiError(502, 'tts-failed', 'DeepSeek speech synthesis stopped before all audio arrived.')
  } finally {
    reader.releaseLock?.()
  }
  if (bytes === 0) throw new ApiError(502, 'tts-failed', 'DeepSeek speech synthesis returned no audio.')
  return { bytes }
}
