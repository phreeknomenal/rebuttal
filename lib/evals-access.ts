import { createHash, timingSafeEqual } from 'node:crypto'

// Rebuttal Evals runs on its own origin and spends Claude credits on every
// run, so cross-origin access is limited to the origins in EVALS_ORIGINS and
// gated by EVALS_PASSCODE.

function allowedOrigins(): string[] {
  return (process.env.EVALS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export function isEvalsOrigin(origin: string | null): origin is string {
  return origin !== null && allowedOrigins().includes(origin)
}

export function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' }
  if (isEvalsOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Evals-Passcode'
    headers['Access-Control-Max-Age'] = '600'
  }
  return headers
}

// Hashing both sides gives equal-length buffers, which timingSafeEqual needs,
// without leaking the passcode length.
export function passcodeMatches(supplied: string | null): boolean {
  const expected = process.env.EVALS_PASSCODE
  if (!expected || !supplied) return false
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(supplied), digest(expected))
}
