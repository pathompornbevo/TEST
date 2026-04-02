import { NextResponse } from 'next/server'
import { NX_CAMERAS } from '@/lib/data'
import { setNXSession } from '@/lib/nxSession'

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

async function tryFetch(url: string, opts: RequestInit = {}) {
  try {
    const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(8000) })
    return { ok: res.ok, status: res.status, res }
  } catch (e) {
    return { ok: false, status: 0, error: (e as Error).message, res: null }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCamera(d: any) {
  return {
    id:        d.id ?? `cam-${Math.random().toString(36).slice(2,8)}`,
    name:      d.name ?? d.physicalId ?? 'Unknown',
    status:    String(d.status ?? '').toLowerCase().includes('online') ? 'Online' : 'Offline',
    model:     d.model ?? undefined,
    vendor:    d.vendor ?? undefined,
    groupName: d.groupName ?? undefined,
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const host     = searchParams.get('host') || process.env.NX_HOST || ''
  const port     = searchParams.get('port') || process.env.NX_PORT || '7001'
  const username = searchParams.get('username') || process.env.NX_USERNAME || 'admin'
  const password = searchParams.get('password') || process.env.NX_PASSWORD || ''

  if (!host) {
    return NextResponse.json({ cameras: NX_CAMERAS, total: NX_CAMERAS.length, source: 'mock' })
  }

  const basicAuth = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`
  const logs: string[] = []

  for (const proto of ['https', 'http']) {
    const base = `${proto}://${host}:${port}`

    // ── v3 Bearer token ──────────────────────────────────────────────────────
    logs.push(`Trying ${base}/rest/v3/login/sessions POST`)
    const loginResult = await tryFetch(`${base}/rest/v3/login/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    logs.push(`  → status ${loginResult.status} ${loginResult.error || ''}`)

    if (loginResult.ok && loginResult.res) {
      const loginData = await loginResult.res.json().catch(() => ({}))
      const token = loginData.token ?? loginData.authToken ?? loginData.access_token
      logs.push(`  → token: ${token ? 'YES' : 'NO'} | keys: ${Object.keys(loginData).join(',')}`)

      if (token) {
        // Save session for stream routes to use
        setNXSession({ host, port, username, password, token })

        const camResult = await tryFetch(`${base}/rest/v3/devices?deviceType=Camera`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        logs.push(`  → cameras status ${camResult.status}`)

        if (camResult.ok && camResult.res) {
          const raw = await camResult.res.json().catch(() => [])
          const list = Array.isArray(raw) ? raw : (raw.data ?? raw.reply ?? [])
          return NextResponse.json({
            cameras: list.map(mapCamera),
            total: list.length,
            source: `nx_v3_${proto}`,
            logs,
          })
        }
      }
    }

    // ── v3 Basic ─────────────────────────────────────────────────────────────
    const v3Basic = await tryFetch(`${base}/rest/v3/devices?deviceType=Camera`, {
      headers: { Authorization: basicAuth },
    })
    if (v3Basic.ok && v3Basic.res) {
      setNXSession({ host, port, username, password })
      const raw = await v3Basic.res.json().catch(() => [])
      const list = Array.isArray(raw) ? raw : (raw.data ?? raw.reply ?? [])
      return NextResponse.json({ cameras: list.map(mapCamera), total: list.length, source: `nx_v3_basic_${proto}`, logs })
    }

    // ── v2 Basic ─────────────────────────────────────────────────────────────
    const v2 = await tryFetch(`${base}/ec2/getCamerasEx`, {
      headers: { Authorization: basicAuth },
    })
    if (v2.ok && v2.res) {
      setNXSession({ host, port, username, password })
      const raw = await v2.res.json().catch(() => [])
      const list = Array.isArray(raw) ? raw : (raw.reply ?? [])
      return NextResponse.json({ cameras: list.map(mapCamera), total: list.length, source: `nx_v2_${proto}`, logs })
    }
  }

  return NextResponse.json({
    cameras: NX_CAMERAS,
    total: NX_CAMERAS.length,
    source: 'mock',
    error: 'เชื่อมต่อ NX ไม่สำเร็จ',
    logs,
  })
}
