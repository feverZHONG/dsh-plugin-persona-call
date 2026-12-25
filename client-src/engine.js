    function createCallController(options = {}) {
      const fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args))
      const api = createCallApi(fetchImpl)
      const mediaDevices = options.mediaDevices ?? (typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined)
      const AudioCtor = options.AudioContext ?? (typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : undefined)
      const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()))
      const waitMs = options.wait ?? (ms => new Promise(resolve => setTimeout(resolve, ms)))
      const revealDelayMs = options.revealDelayMs ?? STREAM_REVEAL_INTERVAL_MS
      const listeners = new Set()
      let serviceEpoch = 0
      let snapshot = {
        phase: 'idle',
        callActive: false,
        muted: false,
        lookup: false,
        activity: null,
        holding: false,
        interjectMode: null,
        autoInterrupt: true,
        personaSource: null,
        personaAvatar: null,
        keypadMode: false,
        messages: [],
        error: null,
        droppedTurns: 0,
        turns: 0,
        service: { status: 'idle', credentialReady: false, checks: null },
      }
      const runtime = {
        callId: 0,
        turnId: 0,
        messageSeq: 0,
        playbackCtx: null,
        captureCtx: null,
        player: null,
        recorder: null,
        watcher: null,
        micStream: null,
        micRecovering: false,
        micCleanup: null,
        captureCleanup: null,
        autoInterrupt: true,
        personaContext: null,
        openingContext: null,
        personaSource: null,
        turnAbort: null,
        history: [],
        profile: null,
        lookup: false,
        holding: false,
        interjectMode: null,
        currentAssistantId: null,
        dropped: 0,
      }
      const emit = () => { for (const listener of [...listeners]) listener() }
      const set = (patch) => { snapshot = { ...snapshot, ...patch }; emit() }
      const isCurrent = id => runtime.callId === id && snapshot.callActive
      const isTurn = (id, turnId) => isCurrent(id) && runtime.turnId === turnId
      const callErrorFrom = error => {
        if (error && typeof error.code === 'string') return { code: error.code, status: typeof error.status === 'number' ? error.status : 0 }
        return { code: 'network', status: 0 }
      }

      function appendMessage(message) {
        set({ messages: [...snapshot.messages, message] })
      }
      function updateMessage(id, patch) {
        set({ messages: snapshot.messages.map(message => message.id === id ? { ...message, ...patch } : message) })
      }
      function dropStreamingMessage() {
        if (snapshot.messages.some(message => message.status === 'streaming')) {
          set({ messages: snapshot.messages.filter(message => message.status !== 'streaming') })
        }
      }

      function releaseRecorder(recorder) {
        if (!recorder || recorder.released) return
        recorder.released = true
        try { recorder.processor.onaudioprocess = null } catch { /* ignore */ }
        for (const node of [recorder.processor, recorder.source, recorder.sink]) {
          try { node?.disconnect() } catch { /* ignore */ }
        }
        if (runtime.recorder === recorder) runtime.recorder = null
      }

      function stopMicStream() {
        if (runtime.micCleanup) {
          try { runtime.micCleanup() } catch { /* ignore */ }
          runtime.micCleanup = null
        }
        const stream = runtime.micStream
        runtime.micStream = null
        for (const track of stream?.getTracks?.() ?? []) {
          try { track.stop() } catch { /* ignore */ }
        }
      }

      function installMicLifecycle(stream, id) {
        if (runtime.micCleanup) {
          try { runtime.micCleanup() } catch { /* ignore */ }
          runtime.micCleanup = null
        }
        const handles = []
        const lost = () => {
          if (runtime.micStream !== stream) return
          runtime.micStream = null
          void recoverMicrophone(id)
        }
        for (const track of stream.getTracks?.() ?? []) {
          if (typeof track.addEventListener !== 'function') continue
          track.addEventListener('ended', lost)
          track.addEventListener('mute', lost)
          handles.push(() => {
            track.removeEventListener?.('ended', lost)
            track.removeEventListener?.('mute', lost)
          })
        }
        runtime.micCleanup = () => { for (const remove of handles) remove() }
      }

      async function recoverMicrophone(id) {
        if (runtime.micRecovering || !isCurrent(id) || !snapshot.callActive) return
        runtime.micRecovering = true
        if (runtime.recorder) releaseRecorder(runtime.recorder)
        if (runtime.watcher) stopWatcher(runtime.watcher)
        try {
          if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') throw callError('mic-unavailable', 0)
          const stream = await mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
          if (!isCurrent(id) || !snapshot.callActive) {
            for (const track of stream.getTracks?.() ?? []) { try { track.stop() } catch { /* ignore */ } }
            return
          }
          runtime.micStream = stream
          installMicLifecycle(stream, id)
          if (snapshot.phase === 'listening') void listen(id)
          else if (['transcribing', 'thinking', 'speaking'].includes(snapshot.phase)) runtime.watcher = startWatcher(id, runtime.turnId)
        } catch {
          if (!isCurrent(id)) return
          runtime.holding = false
          runtime.interjectMode = null
          set({ phase: 'paused', holding: false, interjectMode: null, error: { code: 'mic-unavailable', status: 0 } })
        } finally {
          runtime.micRecovering = false
        }
      }

      function releaseAudio() {
        runtime.micRecovering = false
        if (runtime.captureCleanup) {
          try { runtime.captureCleanup() } catch { /* ignore */ }
          runtime.captureCleanup = null
        }
        runtime.holding = false
        runtime.interjectMode = null
        runtime.currentAssistantId = null
        const abort = runtime.turnAbort
        runtime.turnAbort = null
        try { abort?.abort() } catch { /* ignore */ }
        runtime.turnId += 1
        if (runtime.recorder) releaseRecorder(runtime.recorder)
        if (runtime.watcher) stopWatcher(runtime.watcher)
        stopMicStream()
        try { runtime.player?.stop() } catch { /* ignore */ }
        runtime.player = null
        const playback = runtime.playbackCtx
        const capture = runtime.captureCtx
        runtime.playbackCtx = null
        runtime.captureCtx = null
        for (const context of [playback, capture]) {
          if (context && typeof context.close === 'function') {
            try { void Promise.resolve(context.close()).catch(() => {}) } catch { /* ignore */ }
          }
        }
      }

      async function refreshService() {
        const epoch = ++serviceEpoch
        set({ service: { ...snapshot.service, status: 'checking' } })
        try {
          const payload = await api.getState()
          if (epoch !== serviceEpoch) return
          set({ service: { status: 'ready', credentialReady: payload.credentialReady === true, checks: payload.checks ?? null } })
        } catch (error) {
          if (epoch !== serviceEpoch) return
          set({ service: { status: 'error', credentialReady: false, checks: null } })
        }
      }

      async function listen(id, seed = null) {
        if (!isCurrent(id) || snapshot.muted) return
        const turnId = ++runtime.turnId
        runtime.turnAbort = null
        set({ phase: 'starting', error: null })
        if (runtime.watcher) stopWatcher(runtime.watcher)
        if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
          runtime.holding = false
          runtime.interjectMode = null
          set({ phase: 'paused', holding: false, interjectMode: null, error: { code: 'mic-unavailable', status: 0 } })
          return
        }
        if (!runtime.captureCtx || runtime.captureCtx.state === 'closed') {
          runtime.holding = false
          runtime.interjectMode = null
          set({ phase: 'paused', holding: false, interjectMode: null, error: { code: 'audio-unavailable', status: 0 } })
          return
        }
        let stream = runtime.micStream
        if (!stream) {
          try {
            stream = await mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
            runtime.micStream = stream
            installMicLifecycle(stream, id)
          } catch (error) {
            if (!isCurrent(id) || runtime.turnId !== turnId) return
            const name = error && typeof error.name === 'string' ? error.name : ''
            const code = name === 'NotAllowedError' || name === 'SecurityError' ? 'mic-denied' : 'mic-unavailable'
            runtime.holding = false
            runtime.interjectMode = null
            set({ phase: 'paused', holding: false, interjectMode: null, error: { code, status: 0 } })
            return
          }
        }
        if (!isTurn(id, turnId) || snapshot.muted) {
          if (!isCurrent(id)) stopMicStream()
          return
        }
        const context = runtime.captureCtx
        try { if (context.state === 'suspended') await context.resume() } catch { /* callback still reports state */ }
        if (!isTurn(id, turnId) || snapshot.muted) {
          if (!isCurrent(id)) stopMicStream()
          return
        }
        const source = context.createMediaStreamSource(stream)
        const processor = context.createScriptProcessor(4096, 1, 1)
        const sink = context.createGain()
        sink.gain.value = 0
        source.connect(processor)
        processor.connect(sink)
        sink.connect(context.destination)
        const seeded = Array.isArray(seed) ? seed : []
        const recorder = {
          stream, source, processor, sink, turnId,
          chunks: seeded.map(frame => new Float32Array(frame)),
          totalSamples: seeded.reduce((sum, frame) => sum + frame.length, 0),
          speechStarted: seeded.length > 0, lastSpeechAt: seeded.length > 0 ? now() : 0,
          maxSamples: RECORD_SAMPLE_RATE * MAX_RECORD_SECONDS,
          finishing: false, released: false,
        }
        runtime.recorder = recorder
        processor.onaudioprocess = event => {
          if (recorder.released || recorder.finishing || !isTurn(id, turnId)) return
          const input = event.inputBuffer.getChannelData(0)
          const remaining = recorder.maxSamples - recorder.totalSamples
          if (remaining <= 0) {
            void finishRecording(id, recorder, recorder.speechStarted)
            return
          }
          const take = Math.min(input.length, remaining)
          const copy = new Float32Array(take)
          copy.set(input.subarray(0, take))
          recorder.chunks.push(copy)
          recorder.totalSamples += take
          const level = rmsLevel(copy)
          const time = now()
          if (level >= SPEECH_RMS) {
            recorder.speechStarted = true
            recorder.lastSpeechAt = time
          } else if (recorder.speechStarted && level >= SILENCE_RMS) {
            recorder.lastSpeechAt = time
          }
          if (recorder.speechStarted && time - recorder.lastSpeechAt >= SILENCE_MS) {
            void finishRecording(id, recorder, true)
          } else if (recorder.totalSamples >= recorder.maxSamples) {
            void finishRecording(id, recorder, recorder.speechStarted)
          }
        }
        set({ phase: 'listening', error: null })
      }

      async function finishRecording(id, recorder, submit) {
        if (!recorder || recorder.finishing) return
        if (!isTurn(id, recorder.turnId)) return
        recorder.finishing = true
        if (runtime.holding) {
          runtime.holding = false
          runtime.interjectMode = null
          set({ holding: false, interjectMode: null })
        }
        const totalSamples = recorder.totalSamples
        const chunks = recorder.chunks.slice()
        releaseRecorder(recorder)
        if (!isCurrent(id)) return
        if (!submit || totalSamples === 0) {
          runtime.turnId += 1
          set({ phase: 'paused', error: { code: 'no-speech', status: 0 } })
          return
        }
        const turnId = ++runtime.turnId
        const abort = new AbortController()
        runtime.turnAbort = abort
        const wav = encodePcm16Wav(chunks, RECORD_SAMPLE_RATE, MAX_RECORD_SECONDS)
        await runTurn(id, turnId, abort, wav)
      }

      async function runReplyTurn(id, turnId, abort, userText) {
        let assistantId = null
        let reveal = null
        const lookup = runtime.lookup === true
        runtime.currentAssistantId = null
        try {
          appendMessage({ id: `u${++runtime.messageSeq}`, role: 'user', text: userText, status: 'done' })
          set({ phase: 'thinking', error: null })
          reveal = createRevealPump({
            allowed: () => isTurn(id, turnId),
            onText: text => {
              if (!isTurn(id, turnId) || text.length === 0) return
              if (assistantId === null) {
                assistantId = `a${++runtime.messageSeq}`
                runtime.currentAssistantId = assistantId
                appendMessage({ id: assistantId, role: 'assistant', text, status: 'streaming', citations: [] })
              } else {
                updateMessage(assistantId, { text, status: 'streaming' })
              }
            },
          })

          const trimmed = trimHistory(runtime.history, runtime.personaContext !== null ? HISTORY_MAX_CHARS_WITH_PERSONA : undefined)
          let streamText = ''
          const result = await api.chat({
            profile: runtime.profile,
            history: trimmed.history,
            userText,
            lookup,
            personaContext: runtime.personaContext,
            openingContext: runtime.openingContext,
          }, {
            signal: abort.signal,
            onDelta: text => {
              if (!isTurn(id, turnId)) return
              streamText += text
              // Stream only the sentence the user is allowed to read now. Any
              // later sentences stay buffered until their playback turn, and
              // nothing is spoken until the complete reply passes validation.
              const preview = splitSpeechSentences(streamText)[0] ?? ''
              if (preview.length > 0) reveal.setTarget(preview)
            },
            onActivity: action => {
              if (!isTurn(id, turnId) || !lookup) return
              set({ activity: ACTIVITY_ACTIONS.includes(action) ? action : 'generic' })
            },
          })
          if (!isTurn(id, turnId)) return
          const finalText = typeof result.text === 'string' ? result.text.trim() : streamText.trim()
          if (finalText.length === 0) throw callError('empty-reply', 502)
          if (lookup) {
            if (!Array.isArray(result.assistantBlocks) || result.assistantBlocks.length === 0) throw callError('invalid-response', 502)
            if (utf8ByteLength(result.assistantBlocks) > MAX_REPLAY_BYTES_PER_TURN) throw callError('replay-too-large', 422)
          }
          const citations = lookup ? normalizeSources(result.citations) : []
          const sentences = splitSpeechSentences(finalText)
          if (sentences.length === 0) throw callError('empty-reply', 502)
          reveal.setTarget(sentences[0])
          set({ phase: 'speaking', error: null, activity: null })
          // The complete model reply passed validation first. TTS for the next
          // sentence is prefetched while the current one plays, but its text and
          // audio are released only after the previous sentence has drained.
          const concatPcm = parts => {
            const total = parts.reduce((sum, part) => sum + part.length, 0)
            const merged = new Uint8Array(total)
            let offset = 0
            for (const part of parts) { merged.set(part, offset); offset += part.length }
            return merged
          }
          const collectSpeech = index => {
            if (index >= sentences.length) return null
            const parts = []
            const pending = api.speak({ text: sentences[index], voice: runtime.profile.voice }, {
              signal: abort.signal,
              onAudio: base64 => { parts.push(decodeBase64Bytes(base64)) },
            }).then(() => concatPcm(parts))
            pending.catch(() => {})
            return pending
          }
          // Buffer a whole sentence as one contiguous PCM buffer before any
          // playback. Network-chunk boundaries and underruns can otherwise
          // produce clicks or short noise inside the first sentence.
          const firstRequest = collectSpeech(0)
          let prefetched = collectSpeech(1)
          const firstBytes = await firstRequest
          if (!isTurn(id, turnId)) return
          runtime.player.reset()
          runtime.player.pushBytes(firstBytes)
          await runtime.player.waitForDrained()
          await reveal.whenCaughtUp()
          if (!isTurn(id, turnId)) return
          for (let index = 1; index < sentences.length; index += 1) {
            if (!isTurn(id, turnId)) return
            const buffered = await prefetched
            if (!isTurn(id, turnId)) return
            reveal.setTarget(joinSpeechSentences(sentences, index + 1))
            runtime.player.reset()
            if (buffered) runtime.player.pushBytes(buffered)
            prefetched = collectSpeech(index + 1)
            await runtime.player.waitForDrained()
            await reveal.whenCaughtUp()
          }
          if (!isTurn(id, turnId)) return
          await reveal.whenCaughtUp()
          if (!isTurn(id, turnId)) return
          if (assistantId !== null) updateMessage(assistantId, { text: joinSpeechSentences(sentences), status: 'done', citations })
          // A turn enters context only after the full reply was synthesized
          // and played; cancelled or failed turns never pollute history.
          const assistantEntry = lookup
            ? { role: 'assistant', blocks: result.assistantBlocks }
            : { role: 'assistant', content: finalText }
          runtime.history = [...trimmed.history, { role: 'user', content: userText }, assistantEntry]
          runtime.dropped += trimmed.droppedTurns
          const after = trimHistory(runtime.history, runtime.personaContext !== null ? HISTORY_MAX_CHARS_WITH_PERSONA : undefined)
          runtime.history = after.history
          runtime.dropped += after.droppedTurns
          runtime.currentAssistantId = null
          set({ droppedTurns: runtime.dropped, turns: after.turns })
          if (snapshot.muted) set({ phase: 'paused', error: null })
          else await listen(id)
        } catch (error) {
          if (!isTurn(id, turnId)) return
          if (abort.signal.aborted) return
          try { runtime.player?.stop() } catch { /* ignore */ }
          if (assistantId !== null) {
            if (runtime.currentAssistantId === assistantId) runtime.currentAssistantId = null
            set({ messages: snapshot.messages.filter(message => message.id !== assistantId) })
          }
          set({ phase: 'paused', error: callErrorFrom(error), activity: null })
        } finally {
          reveal?.cancel()
        }
      }

      async function runTurn(id, turnId, abort, wav) {
        let watcher = null
        try {
          set({ phase: 'transcribing', error: null })
          watcher = startWatcher(id, turnId)
          const transcription = await api.transcribe(wav, abort.signal)
          if (!isTurn(id, turnId)) return
          const userText = transcription.text.trim()
          if (userText.length === 0) throw callError('no-speech', 422)
          await runReplyTurn(id, turnId, abort, userText)
        } catch (error) {
          if (!isTurn(id, turnId) || abort.signal.aborted) return
          try { runtime.player?.stop() } catch { /* ignore */ }
          set({ phase: 'paused', error: callErrorFrom(error), activity: null })
        } finally {
          stopWatcher(watcher)
          if (runtime.turnAbort === abort) runtime.turnAbort = null
        }
      }

      async function runKeypadTurn(id, turnId, abort, text) {
        try {
          await runReplyTurn(id, turnId, abort, text)
        } finally {
          if (runtime.turnAbort === abort) runtime.turnAbort = null
        }
      }

      /**
       * The keypad is an input mode, not another audio pipeline. Opening it
       * pauses voice processing but keeps the call-wide microphone track. A
       * submitted key sequence uses the same reply/TTS/history path as speech.
       */
      function setKeypadMode(enabled) {
        if (!snapshot.callActive) return false
        const next = enabled === true
        if (next === snapshot.keypadMode) return true
        if (!next && snapshot.phase !== 'paused') return false
        if (next) {
          set({ keypadMode: true })
          if (!snapshot.muted) setMuted(true)
        } else {
          set({ keypadMode: false })
          if (snapshot.muted) setMuted(false)
          else resume()
        }
        return true
      }

      function sendKeypadInput(value) {
        if (!snapshot.callActive || snapshot.keypadMode !== true || snapshot.phase !== 'paused' || !snapshot.muted) return false
        const text = normalizeKeypadInput(value)
        if (text === null) return false
        const id = runtime.callId
        const turnId = ++runtime.turnId
        const abort = new AbortController()
        runtime.turnAbort = abort
        void runKeypadTurn(id, turnId, abort, text)
        return true
      }

      function sendQuickKey(action) {
        const text = action === 'confirm' ? PHONE_KEY_CONFIRM_TEXT : action === 'cancel' ? PHONE_KEY_CANCEL_TEXT : null
        if (text === null || !snapshot.callActive || snapshot.keypadMode !== true || snapshot.phase !== 'paused' || !snapshot.muted) return false
        const id = runtime.callId
        const turnId = ++runtime.turnId
        const abort = new AbortController()
        runtime.turnAbort = abort
        void runKeypadTurn(id, turnId, abort, text)
        return true
      }

      /**
       * Call-time control for the automatic voice path. Turning it off cancels
       * any partially accumulated trigger immediately; turning it back on must
       * pass the speaking cooldown and sustained-speech window again. Manual
       * Hold/Tap interjection, mute, and hang-up do not depend on this switch.
       */
      function setAutoInterrupt(enabled) {
        if (!snapshot.callActive) return false
        const next = enabled === true
        runtime.autoInterrupt = next
        if (runtime.watcher) {
          runtime.watcher.speechAt = null
          runtime.watcher.speakingSince = null
        }
        if (snapshot.autoInterrupt !== next) set({ autoInterrupt: next })
        return true
      }

      function normalizeOpeningLine(value) {
        if (typeof value !== 'string') return null
        const text = value.replace(/\s+/gu, ' ').trim()
        if (text.length === 0 || Array.from(text).length > MAX_GREETING_CHARS) return null
        return text
      }

      function normalizeOpening(value) {
        if (typeof value === 'string') {
          const text = normalizeOpeningLine(value)
          return text === null ? null : { mode: 'preset', text }
        }
        if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
        if (value.mode === 'generated') return { mode: 'generated', text: null }
        if (value.mode === 'preset') {
          const text = normalizeOpeningLine(value.text)
          return text === null ? null : { mode: 'preset', text }
        }
        return null
      }

      function pcmFromParts(parts) {
        const total = parts.reduce((sum, part) => sum + part.length, 0)
        const merged = new Uint8Array(total)
        let offset = 0
        for (const part of parts) { merged.set(part, offset); offset += part.length }
        return merged
      }

      async function playOpeningPcm(id, turnId, text, assistantId, abort) {
        const parts = []
        await api.speak({ text, voice: runtime.profile.voice }, {
          signal: abort.signal,
          onAudio: base64 => { parts.push(decodeBase64Bytes(base64)) },
        })
        if (!isTurn(id, turnId)) return false
        runtime.player.reset()
        runtime.player.pushBytes(pcmFromParts(parts))
        await runtime.player.waitForDrained()
        if (!isTurn(id, turnId)) return false
        updateMessage(assistantId, { text, status: 'done', citations: [] })
        runtime.openingContext = text
        runtime.currentAssistantId = null
        if (snapshot.muted) set({ phase: 'paused', error: null })
        else await listen(id)
        return true
      }

      async function failOpening(id, turnId, assistantId, error) {
        if (!isCurrent(id) || runtime.turnId !== turnId) return
        try { runtime.player?.stop() } catch { /* ignore */ }
        if (runtime.currentAssistantId === assistantId) runtime.currentAssistantId = null
        if (assistantId !== null) set({ messages: snapshot.messages.filter(message => message.id !== assistantId), activity: null })
        await listen(id)
        // A failed greeting must not make a working call unusable: continue
        // listening and leave a visible, dismissible-by-next-turn error.
        set({ error: callErrorFrom(error), activity: null })
      }

      /**
       * A preset opening is spoken locally in the selected voice without a
       * model call. A completed opening becomes already-spoken context for
       * later turns and can be kept as a saved record's leading assistant line.
       */
      async function runOpening(id, text) {
        const turnId = ++runtime.turnId
        const abort = new AbortController()
        runtime.turnAbort = abort
        const assistantId = `a${++runtime.messageSeq}`
        runtime.currentAssistantId = assistantId
        let watcher = null
        if (runtime.recorder) releaseRecorder(runtime.recorder)
        appendMessage({ id: assistantId, role: 'assistant', text, status: 'streaming', citations: [], opening: true })
        set({ phase: 'speaking', error: null, activity: null })
        watcher = startWatcher(id, turnId)
        try {
          await playOpeningPcm(id, turnId, text, assistantId, abort)
        } catch (error) {
          if (!isTurn(id, turnId) || abort.signal.aborted) return
          await failOpening(id, turnId, assistantId, error)
        } finally {
          stopWatcher(watcher)
          if (runtime.turnAbort === abort) runtime.turnAbort = null
        }
      }

      async function runGeneratedOpening(id) {
        const turnId = ++runtime.turnId
        const abort = new AbortController()
        runtime.turnAbort = abort
        const assistantId = `a${++runtime.messageSeq}`
        let watcher = null
        if (runtime.recorder) releaseRecorder(runtime.recorder)
        set({ phase: 'thinking', error: null, activity: null })
        watcher = startWatcher(id, turnId)
        try {
          let streamText = ''
          const result = await api.chat({
            profile: runtime.profile, history: [], userText: OPENING_USER_TEXT, lookup: false, opening: true,
            personaContext: runtime.personaContext, openingContext: null,
          }, {
            signal: abort.signal,
            onDelta: text => { streamText += text },
          })
          if (!isTurn(id, turnId)) return
          const text = normalizeOpeningLine(typeof result.text === 'string' && result.text.trim().length > 0 ? result.text : streamText)
          if (text === null) throw callError('invalid-response', 502)
          runtime.currentAssistantId = assistantId
          appendMessage({ id: assistantId, role: 'assistant', text, status: 'streaming', citations: [], opening: true })
          set({ phase: 'speaking', error: null, activity: null })
          await playOpeningPcm(id, turnId, text, assistantId, abort)
        } catch (error) {
          if (!isTurn(id, turnId) || abort.signal.aborted) return
          await failOpening(id, turnId, assistantId, error)
        } finally {
          stopWatcher(watcher)
          if (runtime.turnAbort === abort) runtime.turnAbort = null
        }
      }

      async function start(profileInput, options = {}) {
        if (snapshot.callActive) return
        const profile = normalizeProfile(profileInput)
        if (profile === null) throw callError('invalid-profile', 400)
        const lookup = options.lookup === true
        const autoInterrupt = options.autoInterrupt !== false
        const opening = normalizeOpening(options.opening)
        const personaContext = typeof options.personaContext === 'string' && options.personaContext.trim().length > 0 ? options.personaContext.trim() : null
        const personaSource = options.personaSource && typeof options.personaSource === 'object'
          ? { id: String(options.personaSource.id ?? ''), name: String(options.personaSource.name ?? ''), revision: Number(options.personaSource.revision ?? 0) }
          : null
        const personaAvatar = normalizePersonaAvatar(options.personaAvatar)
        releaseAudio()
        if (!AudioCtor) {
          set({ phase: 'idle', callActive: false, error: { code: 'audio-unavailable', status: 0 } })
          return
        }
        if (typeof window !== 'undefined' && window.isSecureContext === false) {
          set({ phase: 'idle', callActive: false, error: { code: 'not-secure', status: 0 } })
          return
        }
        const id = ++runtime.callId
        runtime.turnId += 1
        runtime.messageSeq = 0
        runtime.history = []
        runtime.dropped = 0
        runtime.openingContext = null
        runtime.profile = profile
        runtime.lookup = lookup
        runtime.autoInterrupt = autoInterrupt
        runtime.personaContext = personaContext
        runtime.personaSource = personaSource
        runtime.holding = false
        runtime.interjectMode = null
        runtime.currentAssistantId = null
        runtime.turnAbort = null
        try {
          runtime.playbackCtx = new AudioCtor()
          runtime.captureCtx = new AudioCtor({ sampleRate: RECORD_SAMPLE_RATE })
          if (typeof runtime.captureCtx.addEventListener === 'function') {
            const context = runtime.captureCtx
            const onState = () => {
              if (typeof window !== 'undefined' && context.state === 'suspended' && runtime.captureCtx === context) {
                void context.resume?.().catch?.(() => {})
              }
            }
            context.addEventListener('statechange', onState)
            runtime.captureCleanup = () => context.removeEventListener?.('statechange', onState)
          }
          if (Math.round(runtime.captureCtx.sampleRate) !== RECORD_SAMPLE_RATE) {
            throw callError('audio-unavailable', 0)
          }
          runtime.player = createPcmPlayer(runtime.playbackCtx, TTS_SAMPLE_RATE)
          try { void runtime.playbackCtx.resume?.().catch?.(() => {}) } catch { /* ignore */ }
          set({ phase: 'starting', callActive: true, muted: false, holding: false, interjectMode: null, autoInterrupt, personaSource, personaAvatar, keypadMode: false, lookup, activity: null, messages: [], error: null, droppedTurns: 0, turns: 0 })
        } catch (error) {
          releaseAudio()
          set({ phase: 'idle', callActive: false, personaSource: null, personaAvatar: null, keypadMode: false, error: callErrorFrom(error) })
          return
        }
        await listen(id)
        if (opening !== null && isCurrent(id) && snapshot.phase === 'listening') {
          if (opening.mode === 'generated') await runGeneratedOpening(id)
          else await runOpening(id, opening.text)
        }
      }

      function hangup() {
        runtime.callId += 1
        releaseAudio()
        runtime.history = []
        runtime.openingContext = null
        runtime.profile = null
        runtime.lookup = false
        runtime.personaContext = null
        runtime.personaSource = null
        runtime.dropped = 0
        set({ phase: 'idle', callActive: false, muted: false, holding: false, interjectMode: null, autoInterrupt: true, personaSource: null, personaAvatar: null, keypadMode: false, lookup: false, activity: null, messages: [], error: null, droppedTurns: 0, turns: 0 })
      }

      function finishSpeaking() {
        if (snapshot.phase !== 'listening') return
        const id = runtime.callId
        const recorder = runtime.recorder
        if (recorder) void finishRecording(id, recorder, true)
      }

      function stopWatcher(watcher) {
        if (!watcher || watcher.released) return
        watcher.released = true
        try { watcher.processor.onaudioprocess = null } catch { /* ignore */ }
        for (const node of [watcher.processor, watcher.source, watcher.sink]) {
          try { node?.disconnect() } catch { /* ignore */ }
        }
        if (runtime.watcher === watcher) runtime.watcher = null
      }

      function startWatcher(id, turnId) {
        const stream = runtime.micStream
        const context = runtime.captureCtx
        if (!stream || !context || context.state === 'closed') return null
        const source = context.createMediaStreamSource(stream)
        const processor = context.createScriptProcessor(4096, 1, 1)
        const sink = context.createGain()
        sink.gain.value = 0
        source.connect(processor)
        processor.connect(sink)
        sink.connect(context.destination)
        const watcher = { source, processor, sink, released: false, speechAt: null, speakingSince: null, preRoll: [] }
        runtime.watcher = watcher
        processor.onaudioprocess = event => {
          if (watcher.released || runtime.holding || snapshot.muted || !isTurn(id, turnId)) return
          const input = event.inputBuffer.getChannelData(0)
          const copy = new Float32Array(input.length)
          copy.set(input)
          watcher.preRoll.push(copy)
          if (watcher.preRoll.length > 4) watcher.preRoll.shift()
          if (!runtime.autoInterrupt) {
            watcher.speechAt = null
            return
          }
          const threshold = snapshot.phase === 'speaking' ? WATCH_SPEAKING_RMS : WATCH_SPEECH_RMS
          const level = rmsLevel(copy)
          const time = now()
          if (snapshot.phase === 'speaking') {
            if (watcher.speakingSince === null) watcher.speakingSince = time
            if (time - watcher.speakingSince < WATCH_SPEAKING_COOLDOWN_MS) {
              watcher.speechAt = null
              return
            }
          } else {
            watcher.speakingSince = null
          }
          if (level >= threshold) {
            if (watcher.speechAt === null) watcher.speechAt = time
          } else {
            watcher.speechAt = null
          }
          if (watcher.speechAt !== null && time - watcher.speechAt >= WATCH_SPEECH_MS) {
            const seed = watcher.preRoll.slice()
            watcher.speechAt = null
            stopWatcher(watcher)
            beginInterrupt('voice', seed)
          }
        }
        return watcher
      }

      /**
       * A small, cancellable typewriter. Each target is cumulative visible text;
       * it reveals code points at a steady human-paced rhythm, with small
       * pauses after punctuation. With a zero delay it becomes synchronous so
       * state-machine tests do not depend on wall-clock timers.
       */
      function createRevealPump({ allowed, onText }) {
        let target = []
        let shown = 0
        let closed = false
        let cancelled = false
        let wake = null
        let waiters = []
        const resolveWaiters = () => {
          if (shown < target.length) return
          const pending = waiters
          waiters = []
          for (const resolve of pending) resolve()
        }
        const cancel = () => {
          cancelled = true
          if (wake) { wake(); wake = null }
          const pending = waiters
          waiters = []
          for (const resolve of pending) resolve()
        }
        if (revealDelayMs <= 0) {
          return {
            setTarget(text) {
              target = Array.from(text)
              shown = target.length
              onText(target.join(''))
            },
            whenCaughtUp() { return Promise.resolve() },
            cancel,
          }
        }
        const loop = (async () => {
          while (!cancelled && allowed()) {
            if (shown < target.length) {
              const previous = shown > 0 ? target[shown - 1] : ''
              let delay = revealDelayMs
              if ('。！？!?…；;'.includes(previous)) delay += STREAM_REVEAL_SENTENCE_PAUSE_MS
              else if ('，,、：:'.includes(previous)) delay += STREAM_REVEAL_COMMA_PAUSE_MS
              await waitMs(delay)
              if (cancelled || !allowed()) return
              shown += 1
              onText(target.slice(0, shown).join(''))
              resolveWaiters()
              continue
            }
            if (closed) return
            await new Promise(resolve => { wake = resolve })
            wake = null
          }
        })()
        return {
          setTarget(text) {
            target = Array.from(text)
            if (shown > target.length) {
              shown = target.length
              onText(target.join(''))
            }
            resolveWaiters()
            if (wake) { wake(); wake = null }
          },
          whenCaughtUp() {
            if (shown >= target.length) return Promise.resolve()
            return new Promise(resolve => { waiters.push(resolve) })
          },
          cancel,
        }
      }

      /**
       * Explicit hold-to-interrupt. The old turn is invalidated before its
       * network/audio resources are cancelled, so it can never commit to
       * history after the user takes the floor.
       */
      function beginInterrupt(mode = 'hold', seed = null) {
        if (!snapshot.callActive || runtime.holding) return false
        if (snapshot.keypadMode) return false
        if (!['transcribing', 'thinking', 'speaking'].includes(snapshot.phase)) return false
        if (mode !== 'hold' && mode !== 'tap' && mode !== 'voice') return false
        const id = runtime.callId
        runtime.holding = true
        runtime.interjectMode = mode
        runtime.turnId += 1
        const abort = runtime.turnAbort
        runtime.turnAbort = null
        try { abort?.abort() } catch { /* ignore */ }
        try { runtime.player?.stop() } catch { /* ignore */ }
        const assistantId = runtime.currentAssistantId
        runtime.currentAssistantId = null
        const messages = assistantId === null
          ? snapshot.messages
          : snapshot.messages.map(message => message.id === assistantId && message.role === 'assistant'
            && (message.status === 'streaming' || message.status === 'done')
            ? { ...message, status: 'interrupted' }
            : message)
        set({ messages, phase: 'starting', activity: null, error: null, holding: true, interjectMode: mode, muted: false })
        void listen(id, mode === 'voice' ? seed : null)
        return true
      }

      /** Release of hold-to-interrupt: send what was said, or quietly resume normal listening. */
      function endInterrupt() {
        if (!runtime.holding) return
        const id = runtime.callId
        runtime.holding = false
        runtime.interjectMode = null
        if (!isCurrent(id)) {
          set({ holding: false, interjectMode: null })
          return
        }
        if (snapshot.phase === 'starting') {
          runtime.turnId += 1
          set({ holding: false, interjectMode: null, phase: 'paused', error: null, activity: null })
          void listen(id)
          return
        }
        if (snapshot.phase === 'listening') {
          const recorder = runtime.recorder
          if (recorder && recorder.speechStarted && recorder.totalSamples > 0) {
            void finishRecording(id, recorder, true)
          } else {
            runtime.turnId += 1
            if (recorder) releaseRecorder(recorder)
            set({ holding: false, interjectMode: null, phase: 'paused', error: null, activity: null })
            void listen(id)
          }
          return
        }
        set({ holding: false, interjectMode: null })
      }

      function stopReply() {
        if (!snapshot.callActive) return
        if (!['transcribing', 'thinking', 'speaking'].includes(snapshot.phase)) return
        const id = runtime.callId
        runtime.turnId += 1
        const abort = runtime.turnAbort
        runtime.turnAbort = null
        try { abort?.abort() } catch { /* ignore */ }
        try { runtime.player?.stop() } catch { /* ignore */ }
        runtime.currentAssistantId = null
        dropStreamingMessage()
        if (snapshot.muted) {
          set({ phase: 'paused', error: null, activity: null })
          return
        }
        set({ phase: 'paused', error: null, activity: null })
        void listen(id)
      }

      function setMuted(muted) {
        if (!snapshot.callActive) return
        if (!muted && snapshot.keypadMode) return
        if (muted) {
          if (snapshot.muted) return
          if (snapshot.phase === 'listening' || snapshot.phase === 'starting') {
            runtime.turnId += 1
            runtime.holding = false
            runtime.interjectMode = null
            if (runtime.recorder) releaseRecorder(runtime.recorder)
            set({ muted: true, holding: false, interjectMode: null, phase: 'paused', error: null })
          } else {
            set({ muted: true })
          }
        } else {
          if (!snapshot.muted && snapshot.phase !== 'paused') return
          const error = snapshot.phase === 'paused' ? null : snapshot.error
          set({ muted: false, error })
          if (snapshot.phase === 'paused') void listen(runtime.callId)
        }
      }

      function resume() {
        if (!snapshot.callActive) return
        if (snapshot.keypadMode) return
        if (snapshot.phase !== 'paused') {
          if (snapshot.muted) set({ muted: false })
          return
        }
        set({ muted: false, error: null })
        void listen(runtime.callId)
      }

      async function restart(profileInput, options = {}) {
        hangup()
        await start(profileInput, options)
      }

      function dispose() {
        runtime.callId += 1
        releaseAudio()
        listeners.clear()
      }

      return {
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        getSnapshot() { return snapshot },
        refreshService,
        start,
        hangup,
        finishSpeaking,
        beginInterrupt,
        endInterrupt,
        stopReply,
        setMuted,
        resume,
        setKeypadMode,
        sendKeypadInput,
        sendQuickKey,
        setAutoInterrupt,
        restart,
        dispose,
      }
    }
