import { NextResponse } from 'next/server'
import { getNXSession, setNXSession } from '@/lib/nxSession'

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

async function doLogin(base: string, username: string, password: string): Promise<string | null> {
  try {
    const r = await fetch(`${base}/rest/v3/login/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(6000),
    })
    if (r.ok) {
      const d = await r.json()
      return d.token ?? d.authToken ?? null
    }
  } catch {}
  return null
}

export async function GET(req: Request) {
  const url      = new URL(req.url)
  const cameraId = url.searchParams.get('cameraId') ?? ''
  const type     = url.searchParams.get('type') ?? 'snapshot'

  // Get NX config — prefer session, fallback to query params
  let session = getNXSession()
  
  // If no host in session, check query params (client can pass them)
  if (!session.host) {
    const qHost = url.searchParams.get('host')
    const qPass = url.searchParams.get('password')
    if (qHost) {
      session = {
        host:     qHost,
        port:     url.searchParams.get('port') ?? '7001',
        username: url.searchParams.get('username') ?? 'admin',
        password: qPass ?? '',
      }
      setNXSession(session)
    }
  }

  if (!session.host) {
    return NextResponse.json({ error: 'NX not configured — load cameras from Settings first' }, { status: 503 })
  }

  const { host, port, username, password } = session
  let { token } = session

  const basic = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`

  for (const proto of ['https', 'http']) {
    const base = `${proto}://${host}:${port}`

    // Get fresh token if needed
    if (!token) {
      token = await doLogin(base, username, password) ?? undefined
      if (token) setNXSession({ token })
    }

    const authH = token ? { Authorization: `Bearer ${token}` } : { Authorization: basic }

    if (type === 'snapshot') {
      const endpoints = [
        `${base}/rest/v3/devices/${cameraId}/image?width=1280`,
        `${base}/rest/v3/devices/${cameraId}/image`,
        `${base}/ec2/cameraThumbnail?cameraId=${cameraId}&time=LATEST`,
      ]
      for (const ep of endpoints) {
        try {
          const r = await fetch(ep, { headers: authH, signal: AbortSignal.timeout(6000) })
          if (r.ok) {
            const ct = r.headers.get('Content-Type') ?? 'image/jpeg'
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
          // If 401, try re-login
          if (r.status === 401) {
            token = await doLogin(base, username, password) ?? undefined
            if (token) setNXSession({ token })
          }
        } catch {}
      }
    }
  }

  return NextResponse.json({ error: 'Snapshot unavailable', cameraId }, { status: 503 })
}
