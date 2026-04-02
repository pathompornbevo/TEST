import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const FILE = join(process.cwd(), '.data', 'playlists.json')
function ensureDir() { const d = join(process.cwd(), '.data'); if (!existsSync(d)) mkdirSync(d, {recursive:true}) }

export async function GET() {
  ensureDir()
  try { if (existsSync(FILE)) return NextResponse.json({ playlists: JSON.parse(readFileSync(FILE,'utf8')) }) } catch {}
  return NextResponse.json({ playlists: [] })
}

export async function POST(req: Request) {
  const { playlists } = await req.json()
  ensureDir()
  writeFileSync(FILE, JSON.stringify(playlists, null, 2))
  return NextResponse.json({ success: true })
}
