    function callError(code, status, message) {
      const error = new Error(message || code || 'call failed')
      error.name = 'CallError'
      error.code = typeof code === 'string' && code.length > 0 ? code : 'network'
      error.status = typeof status === 'number' ? status : 0
      return error
    }

    async function readCallJson(response) {
      try {
        const payload = await response.json()
        return payload && typeof payload === 'object' ? payload : null
      } catch {
        return null
      }
    }

    function errorFromResponse(response, payload) {
      let code = payload && typeof payload.code === 'string' ? payload.code : null
      if (code === null) {
        if (response.status === 401 || response.status === 403) code = 'credential-rejected'
        else if (response.status === 413) code = 'payload-too-large'
        else if (response.status === 429) code = 'rate-limited'
        else code = 'http-error'
      }
      const error = callError(code, response.status, payload && typeof payload.message === 'string' ? payload.message : undefined)
      return error
    }

    async function consumeNdjson(response, onEvent, signal) {
      if (!response.body || typeof response.body.getReader !== 'function') throw callError('invalid-response', 502)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      const onAbort = () => { void reader.cancel().catch(() => {}) }
      signal?.addEventListener('abort', onAbort, { once: true })
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          for (;;) {
            const index = buffer.indexOf('\n')
            if (index === -1) break
            const line = buffer.slice(0, index).trim()
            buffer = buffer.slice(index + 1)
            if (line.length === 0) continue
            let event
            try { event = JSON.parse(line) } catch { throw callError('invalid-response', 502) }
            onEvent(event)
          }
        }
        buffer += decoder.decode()
        const tail = buffer.trim()
        if (tail.length > 0) {
          let event
          try { event = JSON.parse(tail) } catch { throw callError('invalid-response', 502) }
          onEvent(event)
        }
      } catch (error) {
        if (signal?.aborted) throw error
        if (error && error.name === 'CallError') throw error
        throw callError('network', 0)
      } finally {
        signal?.removeEventListener('abort', onAbort)
        reader.releaseLock?.()
      }
    }

    function createCallApi(fetchImpl) {
      const doFetch = async (path, init, signal) => {
        try {
          return await fetchImpl(path, { ...init, signal, credentials: 'same-origin', cache: 'no-store' })
        } catch (error) {
          if (signal?.aborted) throw error
          throw callError('network', 0)
        }
      }
      return {
        async getState(signal) {
          const response = await doFetch(ROUTES.state, { method: 'GET', headers: { accept: 'application/json' } }, signal)
          const payload = await readCallJson(response)
          if (!response.ok) throw errorFromResponse(response, payload)
          if (payload === null) throw callError('invalid-response', response.status)
          return payload
        },
        async listPersonas(signal) {
          const response = await doFetch(ROUTES.personas, { method: 'GET', headers: { accept: 'application/json' } }, signal)
          if (!response.ok) throw errorFromResponse(response, await readCallJson(response))
          return readCallJson(response)
        },
        async getPersona(id, signal) {
          const response = await doFetch(ROUTES.persona, {
            method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ id }),
          }, signal)
          if (!response.ok) throw errorFromResponse(response, await readCallJson(response))
          return readCallJson(response)
        },
        async transcribe(wav, signal) {
          const response = await doFetch(ROUTES.transcribe, {
            method: 'POST',
            headers: { 'content-type': 'audio/wav', accept: 'application/json' },
            body: wav,
          }, signal)
          const payload = await readCallJson(response)
          if (!response.ok) throw errorFromResponse(response, payload)
          if (payload === null || typeof payload.text !== 'string') throw callError('invalid-response', response.status)
          return payload
        },
        async chat(body, { signal, onDelta, onActivity } = {}) {
          const response = await doFetch(ROUTES.chat, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body: JSON.stringify(body),
          }, signal)
          if (!response.ok) throw errorFromResponse(response, await readCallJson(response))
          let doneEvent = null
          await consumeNdjson(response, event => {
            if (event.type === 'delta' && typeof event.text === 'string') {
              if (event.text.length > 0) onDelta?.(event.text)
            } else if (event.type === 'activity' && ACTIVITY_ACTIONS.includes(event.action)) {
              onActivity?.(event.action)
            } else if (event.type === 'done') {
              doneEvent = event
            } else if (event.type === 'error') {
              throw callError(event.code, 502, event.message)
            }
          }, signal)
          if (doneEvent === null) throw callError('incomplete-response', 502)
          if (typeof doneEvent.text !== 'string') throw callError('invalid-response', 502)
          return doneEvent
        },
        async speak(body, { signal, onAudio } = {}) {
          const response = await doFetch(ROUTES.speak, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body: JSON.stringify(body),
          }, signal)
          if (!response.ok) throw errorFromResponse(response, await readCallJson(response))
          let doneEvent = null
          await consumeNdjson(response, event => {
            if (event.type === 'audio' && typeof event.data === 'string') {
              onAudio?.(event.data)
            } else if (event.type === 'done') {
              doneEvent = event
            } else if (event.type === 'error') {
              throw callError(event.code, 502, event.message)
            }
          }, signal)
          if (doneEvent === null) throw callError('incomplete-response', 502)
          return doneEvent
        },
        async summarize(body, { signal } = {}) {
          const response = await doFetch(ROUTES.summarize, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(body),
          }, signal)
          const payload = await readCallJson(response)
          if (!response.ok) throw errorFromResponse(response, payload)
          if (payload === null || typeof payload.summary !== 'string') throw callError('invalid-response', response.status)
          return payload
        },
      }
    }
