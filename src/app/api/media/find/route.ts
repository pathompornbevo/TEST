import { NextResponse } from 'next/server'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { join } from 'path'

const MEDIA_FILE = join(process.cwd(), '.data', 'media.json')
const UPLOADS_DIR = join(process.cwd(), 'public', 'uploads')

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const name = searchParams.get('name') ?? ''
  const id   = searchParams.get('id') ?? ''

  // Check media.json first
  try {
    if (existsSync(MEDIA_FILE)) {
      const media: {id:string; name:string; url:string}[] = JSON.parse(readFileSync(MEDIA_FILE, 'utf8'))
      const m = media.find(m => m.id === id) ?? media.find(m => m.name === name)
      if (m?.url) return NextResponse.json({ url: m.url })
    }
  } catch {}

  // Scan uploads dir for file with matching extension
  try {
    if (existsSync(UPLOADS_DIR)) {
      const files = readdirSync(UPLOADS_DIR).filter(f => f !== '.gitkeep')
      const ext = name.split('.').pop()?.toLowerCase() ?? ''
      // Exact match
      const exact = files.find(f => f === name)
      if (exact) return NextResponse.json({ url: `/uploads/${exact}` })
      // Partial match by extension, return newest
      const byExt = files.filter(f => f.toLowerCase().endsWith(`.${ext}`)).sort().reverse()
      if (byExt[0]) return NextResponse.json({ url: `/uploads/${byExt[0]}` })
    }
  } catch {}

  return NextResponse.json({ url: null }, { status: 404 })
}
