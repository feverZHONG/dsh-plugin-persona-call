/** Errors safe to return to the owner-only browser routes. */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function errorPayload(error) {
  if (error instanceof ApiError) return { status: error.status, body: { code: error.code, message: error.message } }
  return { status: 500, body: { code: 'internal', message: 'Unexpected server error.' } }
}

export function abortError() {
  const error = new Error('The operation was aborted.')
  error.name = 'AbortError'
  return error
}
