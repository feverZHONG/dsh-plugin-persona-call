import { MAX_AUDIO_BYTES, RECORD_SAMPLE_RATE } from '../shared/contract.js'
import { ApiError } from './errors.js'

/** Accept exactly the canonical mono 16 kHz PCM16 WAV produced by this plugin's client. */
export function validateRecordedWav(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 44) throw new ApiError(400, 'invalid-audio', 'Recording is not a WAV file.')
  if (buffer.byteLength > MAX_AUDIO_BYTES) throw new ApiError(413, 'audio-too-large', 'Recording exceeds the single-utterance size limit.')
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new ApiError(400, 'invalid-audio', 'Recording is not a RIFF/WAVE file.')
  }
  if (buffer.toString('ascii', 12, 16) !== 'fmt ' || buffer.readUInt32LE(16) !== 16) {
    throw new ApiError(400, 'invalid-audio', 'Recording has an unexpected WAV format chunk.')
  }
  const format = buffer.readUInt16LE(20)
  const channels = buffer.readUInt16LE(22)
  const sampleRate = buffer.readUInt32LE(24)
  const byteRate = buffer.readUInt32LE(28)
  const blockAlign = buffer.readUInt16LE(32)
  const bits = buffer.readUInt16LE(34)
  if (format !== 1 || channels !== 1 || sampleRate !== RECORD_SAMPLE_RATE || bits !== 16 || blockAlign !== 2 || byteRate !== RECORD_SAMPLE_RATE * 2) {
    throw new ApiError(400, 'invalid-audio', 'Recording must be 16 kHz mono 16-bit PCM WAV.')
  }
  if (buffer.toString('ascii', 36, 40) !== 'data') throw new ApiError(400, 'invalid-audio', 'Recording has no data chunk.')
  const dataSize = buffer.readUInt32LE(40)
  if (dataSize === 0 || dataSize % 2 !== 0 || 44 + dataSize !== buffer.byteLength) {
    throw new ApiError(400, 'invalid-audio', 'Recording data length does not match the WAV header.')
  }
  if (buffer.readUInt32LE(4) !== buffer.byteLength - 8) throw new ApiError(400, 'invalid-audio', 'Recording RIFF size does not match its body.')
  return { sampleRate, dataSize, durationMs: Math.round(dataSize / 2 / RECORD_SAMPLE_RATE * 1000) }
}
