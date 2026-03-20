import { createHmac } from 'crypto'

/**
 * Sign and verify cookie values using HMAC-SHA256.
 * Uses SUPABASE_SERVICE_ROLE_KEY as the signing secret (always available server-side).
 */
function getSecret(): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY for cookie signing')
  return secret
}

function hmac(data: string): string {
  return createHmac('sha256', getSecret()).update(data).digest('hex')
}

/**
 * Sign a cookie value: returns "payload.signature"
 */
export function signCookie(payload: string): string {
  const signature = hmac(payload)
  return `${payload}.${signature}`
}

/**
 * Verify and extract a signed cookie value.
 * Returns the payload if valid, null if tampered or invalid.
 */
export function verifyCookie(signedValue: string): string | null {
  const lastDot = signedValue.lastIndexOf('.')
  if (lastDot === -1) return null

  const payload = signedValue.slice(0, lastDot)
  const signature = signedValue.slice(lastDot + 1)

  const expected = hmac(payload)

  // Constant-time comparison to prevent timing attacks
  if (signature.length !== expected.length) return null
  let mismatch = 0
  for (let i = 0; i < signature.length; i++) {
    mismatch |= signature.charCodeAt(i) ^ expected.charCodeAt(i)
  }

  return mismatch === 0 ? payload : null
}
