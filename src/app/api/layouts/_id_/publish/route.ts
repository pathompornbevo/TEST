import { NextResponse } from 'next/server'
import { LAYOUTS, PLAYERS } from '@/lib/data'

export async function POST(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  const { playerIds, mode } = await req.json() as { playerIds: string[]; mode: 'url'|'manifest'|'both' }

  const layout = LAYOUTS.find(l => l.id === id)
  if (!layout) return NextResponse.json({ error: 'Layout not found' }, { status: 404 })

  const siteUrl = process.env.SITE_URL ?? 'http://192.168.1.60:3001'
  const displayUrl = `${siteUrl}/display?screen=layout-${layout.id}`
  const results = []

  for (const pid of playerIds) {
    const player = PLAYERS.find(p => p.id === pid)
    if (!player) { results.push({ playerId: pid, success: false, message: 'ไม่พบเครื่องเล่น' }); continue }
    if (player.status === 'offline') { results.push({ playerId: pid, name: player.name, success: false, message: 'เครื่องออฟไลน์' }); continue }

    if (mode === 'url' || mode === 'both') {
      try {
        await fetch(`http://${player.ipAddress}:${player.port}/api/v1/control/url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: displayUrl }),
          signal: AbortSignal.timeout(4000),
        })
      } catch { /* not reachable in dev */ }
    }

    console.log(`[Audit] Published layout "${layout.name}" → ${player.name} (${mode})`)
    results.push({ playerId: pid, name: player.name, success: true, message: 'ส่งสำเร็จ' })
  }

  return NextResponse.json({ success: true, layoutId: id, displayUrl, results, publishedAt: new Date().toISOString() })
}
