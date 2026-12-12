/** True when the Origin header names the same host as the request. A missing, `null` or malformed Origin is never same-origin (and never throws). */
export function sameOriginHost(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
