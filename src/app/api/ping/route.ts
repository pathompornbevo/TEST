import { NextResponse } from 'next/server'
import { getScreens, saveScreens } from '../screens/helpers'

export async function POST(req: Request) {
  const { screenId, layoutId } = await req.json()
  const screens = getScreens()
  const screen = Object.values(screens).find(s => s.screenId === screenId)
  if (screen) {
    screen.updatedAt = new Date().toISOString()
    if (layoutId) screen.layoutId = layoutId
    saveScreens(screens)
  }
  return NextResponse.json({ ok: true })
}
