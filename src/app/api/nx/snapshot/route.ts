import { NextResponse } from 'next/server'
import { getNXSession, setNXSession } from '@/lib/nxSession'

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

// Login lock — ป้องกัน login พร้อมกันหลาย request (เหมือนเว็บเก่า)
let _loginLock: Promise<string | null> | null = null

async function doLogin(base: string, user: string, pass: string): Promise<string | null> {
  // ถ้ากำลัง login อยู่แล้ว รอผลจาก promise เดิม
  if (_loginLock) return _loginLock
  _loginLock = (async () => {
    try {
      const r = await fetch(`${base}/rest/v3/login/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass }),
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      })
      if (r.ok) {
        const d = await r.json()
        return d.token ?? d.authToken ?? null
      }
    } catch {}
    return null
  })()
  const result = await _loginLock
  _loginLock = null
  return result
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const cameraId = url.searchParams.get('id') ?? ''
  const qHost = url.searchParams.get('host')
  const qPort = url.searchParams.get('port') ?? '7001'
  const qUser = url.searchParams.get('user') ?? 'admin'
  const qPass = url.searchParams.get('pass') ?? ''

  let session = getNXSession()
  if (qHost) {
    // เก็บ token เดิมไว้ถ้า host เดิม — ไม่ reset
    if (session.host === qHost) {
      session = { ...session, port: qPort, username: qUser, password: qPass }
    } else {
      session = { host: qHost, port: qPort, username: qUser, password: qPass }
    }
    setNXSession(session)
  }

  if (!session.host || !cameraId) {
    return NextResponse.json({ error: 'Missing host or cameraId' }, { status: 400 })
  }

  const { host, port, username, password } = session
  // FIX: reuse token จาก session — ไม่ login ใหม่ทุก request
  let token: string | undefined = session.token
  const now = Date.now()

  for (const proto of ['https', 'http']) {
    const base = `${proto}://${host}:${port}`

    // Login เฉพาะเมื่อไม่มี token
    if (!token) {
      const t = await doLogin(base, username, password)
      if (t) {
        token = t
        setNXSession({ ...session, token })
      }
    }

    if (!token) continue

    const authH = { Authorization: `Bearer ${token}` }
    const endpoints = [
      `${base}/rest/v3/devices/${cameraId}/image?size=1280x720&_t=${now}`,
      `${base}/rest/v3/devices/${cameraId}/image?_t=${now}`,
      `${base}/ec2/cameraThumbnail?cameraId=${cameraId}&time=LATEST&_t=${now}`,
    ]

    for (const ep of endpoints) {
      try {
        const r = await fetch(ep, {
          headers: { ...authH, 'Cache-Control': 'no-cache' },
          signal: AbortSignal.timeout(6000),
          cache: 'no-store',
        })
        if (r.ok) {
          const ct = r.headers.get('Content-Type') ?? ''
          if (ct.includes('image') || ct.includes('jpeg') || ct.includes('png') || ct.includes('octet')) {
            return new Response(await r.arrayBuffer(), {
              headers: {
                'Content-Type': ct.includes('octet') ? 'image/jpeg' : ct,
                'Cache-Control': 'no-cache, no-store',
                'Access-Control-Allow-Origin': '*',
              },
            })
          }
        }
        // Token หมดอายุ — login ใหม่ครั้งเดียว แล้ว retry
        if (r.status === 401) {
          setNXSession({ ...session, token: undefined })
          token = undefined
          const newToken = await doLogin(base, username, password)
          if (newToken) {
            token = newToken
            setNXSession({ ...session, token: newToken })
            // retry endpoint นี้
            const r2 = await fetch(ep, {
              headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
              signal: AbortSignal.timeout(6000),
              cache: 'no-store',
            })
            if (r2.ok) {
              const ct2 = r2.headers.get('Content-Type') ?? ''
              if (ct2.includes('image') || ct2.includes('jpeg') || ct2.includes('octet')) {
                return new Response(await r2.arrayBuffer(), {
                  headers: {
                    'Content-Type': ct2.includes('octet') ? 'image/jpeg' : ct2,
                    'Cache-Control': 'no-cache, no-store',
                    'Access-Control-Allow-Origin': '*',
                  },
                })
              }
            }
          }
        }
      } catch {}
    }
  }

  return NextResponse.json({ error: 'Snapshot unavailable', cameraId }, { status: 503 })
}