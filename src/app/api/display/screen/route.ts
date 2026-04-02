import { NextResponse } from 'next/server'
import { getScreens } from '../../screens/helpers'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const LAYOUTS_FILE = join(process.cwd(), '.data', 'layouts.json')

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const screens = getScreens()
  // Find screen by screenId
  const screen = Object.values(screens).find(s => s.screenId === id) ?? null

  let layout = null
  if (screen?.layoutId) {
    try {
      if (existsSync(LAYOUTS_FILE)) {
        const layouts = JSON.parse(readFileSync(LAYOUTS_FILE, 'utf8'))
        layout = layouts.find((l: {id:string}) => l.id === screen.layoutId) ?? null
      }
    } catch {}
  }

  return NextResponse.json({
    screenId: id,
    playerName: screen?.playerName ?? '',
    layoutId: screen?.layoutId ?? '',
    layout
  }, { headers: { 'Cache-Control': 'no-store' } })
}
