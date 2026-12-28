/**
 * Strict RFC 1123 hostname pattern for Firebase `authDomain` values injected
 * into Content-Security-Policy `frame-src`. Requires a valid multi-label FQDN
 * and rejects protocols, paths, ports, whitespace, and CSP delimiters.
 */
export const SAFE_AUTH_DOMAIN_PATTERN =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i

/**
 * Validates a Firebase `authDomain` environment value and returns its canonical
 * HTTPS origin (`https://<domain>`) or `null` when invalid or unset.
 */
export function resolveFirebaseAuthOrigin(rawDomain: string | null | undefined): string | null {
  if (typeof rawDomain !== 'string') return null
  const normalized = rawDomain.trim().toLowerCase()
  if (!normalized || !SAFE_AUTH_DOMAIN_PATTERN.test(normalized)) return null
  return `https://${normalized}`
}
