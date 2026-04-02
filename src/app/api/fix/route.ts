import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'
import { getScreens } from '../screens/helpers'

const DATA_DIR = join(process.cwd(), '.data')
const LAYOUTS_FILE = join(DATA_DIR, 'layouts.json')
const MEDIA_FILE = join(DATA_DIR, 'media.json')

export async function GET() {
  const screens = getScreens()
  const screenList = Object.values(screens).map(s => ({
    token: s.token,
    screenId: s.screenId,
    name: s.playerName,
    layoutId: s.layoutId,
  }))

  if (!existsSync(LAYOUTS_FILE) || !existsSync(MEDIA_FILE)) {
    return NextResponse.json({ 
      error: 'ไปที่ Layout Designer แล้วกด "บันทึก" ก่อน',
      screens: screenList
    })
  }

  const layouts = JSON.parse(readFileSync(LAYOUTS_FILE, 'utf8'))
  const media: {id:string; name:string; url:string}[] = JSON.parse(readFileSync(MEDIA_FILE, 'utf8'))
  let fixCount = 0
  const report: string[] = []

  const fixed = layouts.map((layout: Record<string,unknown>) => ({
    ...layout,
    zones: ((layout.zones as Record<string,unknown>[]) ?? []).map(zone => {
      const content = zone.content as Record<string,unknown>
      if (content?.type !== 'media') return zone
      const mediaUrl = String(content.mediaUrl ?? '')
      const mediaName = String(content.mediaName ?? '')
      const mediaId = String(content.mediaId ?? '')
      if (mediaUrl.startsWith('/uploads/')) { report.push(`✅ ${mediaName} OK`); return zone }
      const byId = media.find(m => m.id === mediaId)
      if (byId?.url?.startsWith('/uploads/')) {
        fixCount++; report.push(`🔧 ${mediaName} fixed`)
        return { ...zone, content: { ...content, mediaUrl: byId.url } }
      }
      const byName = media.find(m => m.name === mediaName)
      if (byName?.url?.startsWith('/uploads/')) {
        fixCount++; report.push(`🔧 ${mediaName} fixed by name → ${byName.url}`)
        return { ...zone, content: { ...content, mediaId: byName.id, mediaUrl: byName.url } }
      }
      report.push(`❌ ${mediaName} NOT FOUND`)
      return zone
    })
  }))

  if (fixCount > 0) writeFileSync(LAYOUTS_FILE, JSON.stringify(fixed, null, 2))

  // Check which layout each screen uses
  const screenStatus = screenList.map(s => {
    const l = layouts.find((x: Record<string,unknown>) => x.id === s.layoutId)
    return {
      name: s.name,
      screenId: s.screenId,
      layoutId: s.layoutId,
      layoutFound: !!l,
      layoutName: l ? l.name : 'NOT FOUND - need to assign in จัดการจอ',
    }
  })

  return NextResponse.json({ success: true, fixedZones: fixCount, report, screens: screenStatus })
}
