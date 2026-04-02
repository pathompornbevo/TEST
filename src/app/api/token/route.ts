import { NextResponse } from 'next/server'
import { getScreens, saveScreens, generateScreenId } from '../screens/helpers'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const LAYOUTS_FILE = join(process.cwd(), '.data', 'layouts.json')

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const token = searchParams.get('t') ?? ''

  if (!token) return NextResponse.json({ error: 'No token' }, { status: 400 })

  const screens = getScreens()
  let screen = screens[token]

  // ── Auto-register: ถ้าไม่เจอ token ให้สร้าง screen ใหม่อัตโนมัติ ────────────
  if (!screen) {
    // หา layout แรกที่มีอยู่
    let layoutId = ''
    try {
      if (existsSync(LAYOUTS_FILE)) {
        const layouts = JSON.parse(readFileSync(LAYOUTS_FILE, 'utf8'))
        layoutId = layouts[0]?.id ?? ''
      }
    } catch {}

    screen = {
      token,
      screenId: generateScreenId(),
      layoutId,
      playerName: `BrightSign (${token.slice(-8)})`,
      updatedAt: new Date().toISOString(),
    }
    screens[token] = screen
    saveScreens(screens)
    
    console.log(`[TOKEN] Auto-registered new screen: ${token} → ${screen.screenId}`)
  }

  return NextResponse.json({
    found: true,
    screenId: screen.screenId,
    layoutId: screen.layoutId,
    playerName: screen.playerName,
    hasLayout: !!screen.layoutId,
    displayUrl: `/display?screen=${screen.screenId}`
  })
}
