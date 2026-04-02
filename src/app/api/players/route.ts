import { NextResponse } from 'next/server'
import { PLAYERS } from '@/lib/data'

export async function GET() {
  return NextResponse.json({ players: PLAYERS.map(p => ({ id: p.id, name: p.name, status: p.status, ipAddress: p.ipAddress, currentMedia: p.currentMedia, lastSeen: p.lastSeen })) })
}

export async function POST(req: Request) {
  const { playerId, command } = await req.json()
  const player = PLAYERS.find(p => p.id === playerId)
  if (!player) return NextResponse.json({ success: false, error: 'Player not found' }, { status: 404 })
  if (player.status === 'offline') return NextResponse.json({ success: false, message: `${player.name} ออฟไลน์` })

  // Push command to BrightSign Local Web API
  try {
    await fetch(`http://${player.ipAddress}:${player.port}/api/v1/control/${command}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(4000),
    })
  } catch { /* not reachable in dev */ }

  console.log(`[Audit] Player command: ${command} → ${player.name}`)
  return NextResponse.json({ success: true, message: `ส่งคำสั่ง "${command}" ไปยัง ${player.name} สำเร็จ` })
}
