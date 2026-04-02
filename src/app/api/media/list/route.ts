import { NextResponse } from 'next/server'
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = join(process.cwd(), '.data')
const MEDIA_FILE = join(DATA_DIR, 'media.json')

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

export async function GET() {
  ensureDir()
  try {
    if (existsSync(MEDIA_FILE)) {
      return NextResponse.json({ media: JSON.parse(readFileSync(MEDIA_FILE, 'utf8')) })
    }
  } catch {}
  return NextResponse.json({ media: [] })
}

export async function POST(req: Request) {
  const { media } = await req.json()
  ensureDir()
  try {
    const cleaned = (media ?? []).map((m: Record<string, unknown>) => ({
      id: m.id, name: m.name, type: m.type,
      url: String(m.url ?? '').startsWith('blob:') ? '' : m.url,
      size: m.size, category: m.category, tags: m.tags,
    }))
    writeFileSync(MEDIA_FILE, JSON.stringify(cleaned, null, 2))
    return NextResponse.json({ success: true, count: cleaned.length })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
