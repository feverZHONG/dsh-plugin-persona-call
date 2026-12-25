import { ApiError } from './errors.js'

/**
 * Read a Server-Sent Events stream without buffering the entire response.
 * DeepSeek may send keep-alive comment lines between events.
 */
export async function* readSse(body, { maxBytes }) {
  if (!body || typeof body[Symbol.asyncIterator] !== 'function') {
    throw new ApiError(502, 'invalid-response', 'The model response is not a readable stream.')
  }
  const decoder = new TextDecoder()
  let buffer = ''
  let bytes = 0
  let eventName = ''
  let dataLines = []

  function consume(line) {
    if (line === '') {
      const ready = dataLines.length > 0 ? { event: eventName || 'message', data: dataLines.join('\n') } : null
      eventName = ''
      dataLines = []
      return ready
    }
    if (line.startsWith(':')) return null
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') eventName = value
    else if (field === 'data') dataLines.push(value)
    return null
  }

  for await (const chunk of body) {
    const bytesChunk = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
    bytes += bytesChunk.byteLength
    if (bytes > maxBytes) throw new ApiError(502, 'response-too-large', 'The model stream exceeded its size limit.')
    buffer += decoder.decode(bytesChunk, { stream: true })
    for (;;) {
      let end = buffer.indexOf('\n')
      if (end === -1) break
      let line = buffer.slice(0, end)
      buffer = buffer.slice(end + 1)
      if (line.endsWith('\r')) line = line.slice(0, -1)
      const ready = consume(line)
      if (ready) yield ready
    }
  }
  buffer += decoder.decode()
  if (buffer.length > 0) {
    let line = buffer
    if (line.endsWith('\r')) line = line.slice(0, -1)
    const ready = consume(line)
    if (ready) yield ready
  }
  const final = consume('')
  if (final) yield final
}
