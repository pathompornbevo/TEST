/**
 * Server-side NX session - module-level singleton
 * ใช้ module variable แทน global เพื่อให้ทำงานใน Next.js App Router
 */

interface NXSessionData {
  host: string
  port: string
  username: string
  password: string
  token?: string
}

// Module-level variable — persist ตลอด lifetime ของ server process
let _session: NXSessionData = {
  host:     process.env.NX_HOST     ?? '',
  port:     process.env.NX_PORT     ?? '7001',
  username: process.env.NX_USERNAME ?? 'admin',
  password: process.env.NX_PASSWORD ?? '',
  token:    undefined,
}

export function setNXSession(data: Partial<NXSessionData>) {
  _session = { ..._session, ...data }
}

export function getNXSession(): NXSessionData {
  return _session
}