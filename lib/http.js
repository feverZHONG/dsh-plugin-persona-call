import { ApiError } from './errors.js'

export function isOwner(peer) {
  return peer?.principal?.kind === 'owner'
}

export function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(JSON.stringify(payload))
}

export function sendMethodNotAllowed(res, allow) {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = 405
  res.setHeader('allow', allow)
  res.end()
}

/** Read a request body with a hard byte ceiling; null means the ceiling was exceeded. */
export async function readBoundedBody(req, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.byteLength
    if (size > limit) {
      req.resume()
      return null
    }
    chunks.push(bytes)
  }
  return Buffer.concat(chunks, size)
}

export async function readJsonBody(req, limit) {
  const raw = await readBoundedBody(req, limit)
  if (raw === null) throw new ApiError(413, 'payload-too-large', 'Request body is too large.')
  let value
  try {
    value = JSON.parse(raw.toString('utf8'))
  } catch {
    throw new ApiError(400, 'invalid-request', 'Request body must be valid JSON.')
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'invalid-request', 'Request body must be a JSON object.')
  }
  return value
}

/** Start an NDJSON response. Callers write complete JSON lines and end the stream. */
export function startNdjson(res) {
  res.statusCode = 200
  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.flushHeaders?.()
}

export function writeNdjson(res, payload) {
  if (res.writableEnded || res.destroyed) return false
  res.write(`${JSON.stringify(payload)}\n`)
  return true
}
