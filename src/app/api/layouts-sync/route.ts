import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = join(process.cwd(), '.data')
const LAYOUTS_FILE = join(DATA_DIR, 'layouts.json')
const MEDIA_FILE = join(DATA_DIR, 'media.json')

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

export async function GET() {
  ensureDir()
  try {
    if (existsSync(LAYOUTS_FILE)) {
      const layouts = JSON.parse(readFileSync(LAYOUTS_FILE, 'utf8'))
      return NextResponse.json({ layouts }, { headers: { 'Cache-Control': 'no-store' } })
    }
  } catch {}
  return NextResponse.json({ layouts: [] }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const { layouts } = await req.json()
  ensureDir()
  try {
    // Load server media to resolve mediaIds → URLs
    let serverMedia: {id:string; name:string; url:string}[] = []
    try {
      if (existsSync(MEDIA_FILE)) serverMedia = JSON.parse(readFileSync(MEDIA_FILE, 'utf8'))
    } catch {}

    // Fix zones: if mediaId not found in serverMedia but name matches, update mediaId
    const fixedLayouts = layouts.map((layout: Record<string, unknown>) => ({
      ...layout,
      zones: ((layout.zones as Record<string, unknown>[]) ?? []).map(zone => {
        if (zone.content && (zone.content as Record<string, unknown>).type === 'media') {
          const content = zone.content as Record<string, unknown>
          const mediaId = content.mediaId as string
          const mediaName = content.mediaName as string
          const mediaUrl = content.mediaUrl as string

          // If current mediaUrl is blob: or empty, try to fix it
          if (!mediaUrl || String(mediaUrl).startsWith('blob:')) {
            // Try find by mediaId first
            const byId = serverMedia.find(m => m.id === mediaId)
            if (byId) {
              return { ...zone, content: { ...content, mediaUrl: byId.url } }
            }
            // Try find by name
            const byName = serverMedia.find(m => m.name === mediaName)
            if (byName) {
              return { ...zone, content: { ...content, mediaId: byName.id, mediaUrl: byName.url } }
            }
          }
        }
        return zone
      })
    }))

    writeFileSync(LAYOUTS_FILE, JSON.stringify(fixedLayouts, null, 2))
    return NextResponse.json({ success: true, count: fixedLayouts.length })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
