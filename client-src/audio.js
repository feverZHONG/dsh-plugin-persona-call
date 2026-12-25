    function encodePcm16Wav(chunks, sampleRate, maxSeconds) {
      const maxSamples = Math.floor(sampleRate * maxSeconds)
      let total = 0
      for (const chunk of chunks) total += chunk.length
      const samples = Math.min(total, maxSamples)
      const buffer = new ArrayBuffer(44 + samples * 2)
      const view = new DataView(buffer)
      const writeAscii = (offset, text) => {
        for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
      }
      writeAscii(0, 'RIFF')
      view.setUint32(4, 36 + samples * 2, true)
      writeAscii(8, 'WAVE')
      writeAscii(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, sampleRate, true)
      view.setUint32(28, sampleRate * 2, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      writeAscii(36, 'data')
      view.setUint32(40, samples * 2, true)
      let offset = 44
      let written = 0
      for (const chunk of chunks) {
        for (let i = 0; i < chunk.length && written < samples; i++, written++) {
          const sample = Math.max(-1, Math.min(1, chunk[i]))
          view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
          offset += 2
        }
        if (written >= samples) break
      }
      return new Uint8Array(buffer)
    }

    function rmsLevel(samples) {
      if (!samples || samples.length === 0) return 0
      let sum = 0
      for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
      return Math.sqrt(sum / samples.length)
    }

    function decodeBase64Bytes(text) {
      const raw = atob(text)
      const bytes = new Uint8Array(raw.length)
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
      return bytes
    }

    function pcm16ToFloat32(bytes) {
      const samples = new Float32Array(bytes.length >> 1)
      const view = new DataView(bytes.buffer, bytes.byteOffset, samples.length * 2)
      for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 0x8000
      return samples
    }

    /**
     * Schedule 24 kHz mono PCM chunks as they arrive. Pure transport delays
     * create a small gap; already scheduled audio is never replayed late.
     */
    function createPcmPlayer(audioContext, sampleRate) {
      let leftover = null
      let nextTime = 0
      const sources = new Set()
      const drainWaiters = new Set()
      const settle = () => {
        if (sources.size > 0) return
        for (const resolve of [...drainWaiters]) resolve()
        drainWaiters.clear()
      }
      function schedule(samples) {
        if (samples.length === 0) return
        const buffer = audioContext.createBuffer(1, samples.length, sampleRate)
        buffer.copyToChannel(samples, 0)
        const source = audioContext.createBufferSource()
        source.buffer = buffer
        source.connect(audioContext.destination)
        const now = audioContext.currentTime
        const startAt = nextTime > now + 0.02 ? nextTime : now + 0.05
        sources.add(source)
        source.onended = () => {
          sources.delete(source)
          settle()
        }
        source.start(startAt)
        nextTime = startAt + buffer.duration
      }
      function pushBytes(input) {
        let bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
        if (leftover !== null) {
          const merged = new Uint8Array(bytes.length + 1)
          merged[0] = leftover
          merged.set(bytes, 1)
          bytes = merged
          leftover = null
        }
        if (bytes.length % 2 === 1) {
          leftover = bytes[bytes.length - 1]
          bytes = bytes.subarray(0, bytes.length - 1)
        }
        if (bytes.length > 0) schedule(pcm16ToFloat32(bytes))
      }
      return {
        reset() {
          leftover = null
          nextTime = 0
        },
        pushBase64(data) {
          pushBytes(decodeBase64Bytes(data))
        },
        pushBytes,
        stop() {
          for (const source of [...sources]) {
            source.onended = null
            try { source.stop() } catch { /* already stopped */ }
            try { source.disconnect() } catch { /* already disconnected */ }
          }
          sources.clear()
          leftover = null
          nextTime = 0
          settle()
        },
        waitForDrained() {
          if (sources.size === 0) return Promise.resolve()
          return new Promise(resolve => drainWaiters.add(resolve))
        },
      }
    }
