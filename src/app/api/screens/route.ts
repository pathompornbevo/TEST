import { NextResponse } from 'next/server'
import { getScreens, saveScreens, generateToken, generateScreenId } from './helpers'

export async function GET() {
  const screens = getScreens()
  return NextResponse.json({ screens, total: Object.keys(screens).length })
}

export async function POST(req: Request) {
  const body = await req.json()
  const { playerName, playerIp, location, layoutId, customToken } = body

  const token = customToken?.trim() || generateToken()
  const screenId = generateScreenId()

  const screens = getScreens()
  screens[token] = {
    token, screenId, layoutId: layoutId || '',
    playerName: playerName || 'จอใหม่',
    playerIp, location,
    updatedAt: new Date().toISOString()
  }
  saveScreens(screens)

  return NextResponse.json({ success: true, token, screenId })
}

export async function PATCH(req: Request) {
  const body = await req.json()
  const { token, layoutId, playerName, playerIp, location } = body
  const screens = getScreens()
  
  // Upsert - create if not exists
  if (!screens[token]) {
    screens[token] = {
      token,
      screenId: generateScreenId(),
      layoutId: layoutId ?? '',
      playerName: playerName ?? 'จอใหม่',
      playerIp, location,
      updatedAt: new Date().toISOString()
    }
  } else {
    screens[token] = {
      ...screens[token],
      ...(layoutId !== undefined && { layoutId }),
      ...(playerName !== undefined && { playerName }),
      ...(playerIp !== undefined && { playerIp }),
      ...(location !== undefined && { location }),
      updatedAt: new Date().toISOString()
    }
  }
  saveScreens(screens)
  return NextResponse.json({ success: true, screenId: screens[token].screenId })
}

export async function DELETE(req: Request) {
  const { token } = await req.json()
  const screens = getScreens()
  delete screens[token]
  saveScreens(screens)
  return NextResponse.json({ success: true })
}
