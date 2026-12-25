import {
  MAX_CHAT_BODY_BYTES,
  MAX_OPENING_CONTEXT_CHARS,
  MAX_PROFILE_NAME,
  MAX_SPEAK_BODY_BYTES,
  MAX_SUMMARY_BODY_BYTES,
  HISTORY_MAX_CHARS_WITH_PERSONA,
  MAX_PERSONA_CONTEXT_CHARS,
  MAX_TRANSCRIBE_BODY_BYTES,
  MAX_TTS_CHARS,
  MAX_USER_CHARS,
  ROUTES,
  isRecord,
  normalizeHistory,
  normalizeProfile,
  normalizePersonaContext,
  normalizeRecordMessages,
  normalizeVoice,
  trimHistory,
} from './shared/contract.js'
import { ApiError, errorPayload } from './lib/errors.js'
import {
  isOwner,
  readBoundedBody,
  readJsonBody,
  sendJson,
  sendMethodNotAllowed,
  startNdjson,
  writeNdjson,
} from './lib/http.js'
import { checkCredential, streamReply, summarizeCall, synthesize, transcribeWav } from './lib/deepseek.js'
import { validateRecordedWav } from './lib/wav.js'

export const name = 'persona-call'
/** DeepSeek authorization is the only source of credentials for the three official calls. */
export const inject = ['webServer', 'deepseekAuth']

function contentTypeEssence(req) {
  return String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
}

function userTextFrom(body) {
  if (!isRecord(body) || typeof body.userText !== 'string') throw new ApiError(400, 'invalid-chat', 'userText is required.')
  const text = body.userText.replace(/\r\n?/gu, '\n').trim()
  if (text.length === 0) throw new ApiError(400, 'invalid-chat', 'userText must not be empty.')
  if (text.length > MAX_USER_CHARS) throw new ApiError(400, 'user-text-too-long', 'userText exceeds the maximum length.')
  return text
}

function openingContextFrom(body) {
  if (body.openingContext === undefined || body.openingContext === null) return null
  if (typeof body.openingContext !== 'string') throw new ApiError(400, 'invalid-opening-context', 'openingContext must be a string.')
  const text = body.openingContext.replace(/\r\n?/gu, '\n').trim()
  if (text.length === 0) return null
  if (Array.from(text).length > MAX_OPENING_CONTEXT_CHARS) throw new ApiError(400, 'opening-context-too-long', 'openingContext exceeds the maximum length.')
  return text
}

/**
 * Owner-only local routes. They talk to the three official DeepSeek endpoints
 * directly, keep no call history on disk, and never expose credentials.
 */
export function apply(ctx) {
  function route(path, method, handle) {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact',
      auth: 'required',
      path,
      handler: async (req, res, peer) => {
        if (!isOwner(peer)) {
          sendJson(res, 403, { code: 'forbidden', message: 'Owner access required.' })
          return
        }
        if (req.method !== method) {
          sendMethodNotAllowed(res, method)
          return
        }
        const controller = new AbortController()
        const abort = () => { if (!res.writableEnded) controller.abort() }
        if (typeof res.on === 'function') res.on('close', abort)
        try {
          await handle(req, res, controller.signal)
        } catch (error) {
          if (controller.signal.aborted || res.writableEnded || res.destroyed) return
          const payload = errorPayload(error)
          if (!res.headersSent) {
            sendJson(res, payload.status, payload.body)
          } else {
            writeNdjson(res, { type: 'error', code: payload.body.code, message: payload.body.message })
            res.end()
          }
        } finally {
          res.removeListener?.('close', abort)
        }
      },
    }), `persona-call: route ${path}`)
  }

  route(ROUTES.state, 'GET', async (req, res, signal) => {
    let result
    try {
      result = await checkCredential(ctx, { signal })
    } catch {
      result = { credentialReady: false, checks: { messages: false, asr: false, tts: false } }
    }
    sendJson(res, 200, result)
  })

  const workbench = () => {
    const service = ctx.get('personaWorkbench', false)
    return service && service.version === 1 && typeof service.listPersonas === 'function' && typeof service.getPersonaSnapshot === 'function' ? service : null
  }
  route(ROUTES.personas, 'GET', async (req, res) => {
    const service = workbench()
    if (!service) {
      sendJson(res, 200, { available: false, version: 1, personas: [] })
      return
    }
    sendJson(res, 200, { available: true, ...service.listPersonas() })
  })
  route(ROUTES.persona, 'POST', async (req, res) => {
    if (contentTypeEssence(req) !== 'application/json') throw new ApiError(415, 'unsupported-media-type', 'Content-Type must be application/json.')
    const body = await readJsonBody(req, 4096)
    if (typeof body.id !== 'string' || body.id.length === 0 || body.id.length > 200) throw new ApiError(400, 'invalid-persona', 'id is required.')
    const service = workbench()
    if (!service) throw new ApiError(503, 'workbench-unavailable', 'persona-workbench is not available.')
    const snapshot = service.getPersonaSnapshot(body.id)
    if (!snapshot) throw new ApiError(404, 'persona-not-found', 'Saved workbench persona not found.')
    if (snapshot.contextChars > MAX_PERSONA_CONTEXT_CHARS) throw new ApiError(422, 'persona-context-too-long', 'Workbench persona context exceeds the voice-call limit.')
    sendJson(res, 200, snapshot)
  })

  route(ROUTES.transcribe, 'POST', async (req, res, signal) => {
    const essence = contentTypeEssence(req)
    if (essence !== 'audio/wav' && essence !== 'audio/x-wav' && essence !== 'application/octet-stream') {
      throw new ApiError(415, 'unsupported-media-type', 'Content-Type must be audio/wav.')
    }
    const wav = await readBoundedBody(req, MAX_TRANSCRIBE_BODY_BYTES)
    if (wav === null) throw new ApiError(413, 'audio-too-large', 'Recording exceeds the single-utterance size limit.')
    validateRecordedWav(wav)
    const result = await transcribeWav(ctx, wav, { signal })
    sendJson(res, 200, result)
  })

  route(ROUTES.chat, 'POST', async (req, res, signal) => {
    if (contentTypeEssence(req) !== 'application/json') {
      throw new ApiError(415, 'unsupported-media-type', 'Content-Type must be application/json.')
    }
    const body = await readJsonBody(req, MAX_CHAT_BODY_BYTES)
    const profile = normalizeProfile(body.profile)
    if (profile === null) throw new ApiError(400, 'invalid-profile', 'The character profile is invalid.')
    const userText = userTextFrom(body)
    if (body.lookup !== undefined && typeof body.lookup !== 'boolean') {
      throw new ApiError(400, 'invalid-chat', 'lookup must be a boolean.')
    }
    if (body.opening !== undefined && typeof body.opening !== 'boolean') {
      throw new ApiError(400, 'invalid-chat', 'opening must be a boolean.')
    }
    const opening = body.opening === true
    const lookup = !opening && body.lookup === true
    const openingContext = openingContextFrom(body)
    const personaContext = normalizePersonaContext(body.personaContext)
    if (personaContext === undefined) throw new ApiError(400, 'invalid-persona-context', 'personaContext is invalid or too long.')
    if (personaContext !== null && lookup) throw new ApiError(400, 'persona-lookup-conflict', 'Workbench persona context cannot be combined with web lookup.')
    const rawHistory = body.history === undefined ? [] : normalizeHistory(body.history, { lookup })
    if (rawHistory === null) throw new ApiError(400, 'invalid-history', 'The call history is invalid.')
    const trimmed = trimHistory(rawHistory, personaContext !== null ? HISTORY_MAX_CHARS_WITH_PERSONA : undefined)

    startNdjson(res)
    const result = await streamReply(ctx, { profile, history: trimmed.history, userText, lookup, personaContext, opening, openingContext }, {
      signal,
      onDelta: text => { writeNdjson(res, { type: 'delta', text }) },
      onActivity: action => { writeNdjson(res, { type: 'activity', action }) },
    })
    writeNdjson(res, {
      type: 'done',
      text: result.text,
      stopReason: result.stopReason,
      usage: result.usage,
      contextDropped: trimmed.droppedTurns,
      contextTurns: trimmed.turns + 1,
      ...(lookup ? { citations: result.sources, assistantBlocks: result.blocks } : {}),
    })
    res.end()
  })

  route(ROUTES.speak, 'POST', async (req, res, signal) => {
    if (contentTypeEssence(req) !== 'application/json') {
      throw new ApiError(415, 'unsupported-media-type', 'Content-Type must be application/json.')
    }
    const body = await readJsonBody(req, MAX_SPEAK_BODY_BYTES)
    if (typeof body.text !== 'string' || body.text.trim().length === 0 || [...body.text].length > MAX_TTS_CHARS) {
      throw new ApiError(400, 'invalid-speech', 'Speech text is empty or exceeds the service guard limit.')
    }
    const voice = normalizeVoice(body.voice)
    if (voice === null) throw new ApiError(400, 'invalid-voice', 'Voice must be stella or tide.')
    startNdjson(res)
    const result = await synthesize(ctx, { text: body.text, voice }, {
      signal,
      onAudio: bytes => { writeNdjson(res, { type: 'audio', data: bytes.toString('base64') }) },
    })
    writeNdjson(res, { type: 'done', bytes: result.bytes })
    res.end()
  })

  route(ROUTES.summarize, 'POST', async (req, res, signal) => {
    if (contentTypeEssence(req) !== 'application/json') {
      throw new ApiError(415, 'unsupported-media-type', 'Content-Type must be application/json.')
    }
    const body = await readJsonBody(req, MAX_SUMMARY_BODY_BYTES)
    if (typeof body.personaName !== 'string') throw new ApiError(400, 'invalid-summary', 'personaName is required.')
    const personaName = body.personaName.replace(/\r\n?/gu, '\n').trim()
    if (personaName.length === 0 || personaName.length > MAX_PROFILE_NAME || /[\u0000-\u001f\u007f]/u.test(personaName)) {
      throw new ApiError(400, 'invalid-summary', 'personaName is invalid.')
    }
    const messages = normalizeRecordMessages(body.messages)
    if (messages === null) throw new ApiError(400, 'invalid-summary', 'The transcript is invalid or too long.')
    const result = await summarizeCall(ctx, { personaName, messages }, { signal })
    sendJson(res, 200, { summary: result.summary })
  })
}
