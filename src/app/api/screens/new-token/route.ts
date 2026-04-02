import { NextResponse } from 'next/server'
import { getScreens, saveScreens, generateToken, generateScreenId } from '../helpers'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const name = searchParams.get('name') || 'BrightSign'
  const ip   = searchParams.get('ip')   || ''

  let layoutId = ''
  try {
    const f = join(process.cwd(), '.data', 'layouts.json')
    if (existsSync(f)) {
      const layouts = JSON.parse(readFileSync(f, 'utf8'))
      layoutId = layouts[0]?.id ?? ''
    }
  } catch {}

  const token = generateToken()
  const screenId = generateScreenId()
  const screens = getScreens()
  screens[token] = { token, screenId, layoutId, playerName: name, playerIp: ip, updatedAt: new Date().toISOString() }
  saveScreens(screens)
  return NextResponse.json({ token, screenId, layoutId })
}
