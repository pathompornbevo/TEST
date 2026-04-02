import { NextResponse } from 'next/server'
import { getScreens } from '../screens/helpers'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { join } from 'path'

export async function GET() {
  const screens = getScreens()
  let layouts: unknown[] = []
  let media: unknown[] = []
  const layoutsFile = join(process.cwd(), '.data', 'layouts.json')
  const mediaFile = join(process.cwd(), '.data', 'media.json')
  const uploadsDir = join(process.cwd(), 'public', 'uploads')

  try { if (existsSync(layoutsFile)) layouts = JSON.parse(readFileSync(layoutsFile, 'utf8')) } catch {}
  try { if (existsSync(mediaFile)) media = JSON.parse(readFileSync(mediaFile, 'utf8')) } catch {}
  
  let uploadedFiles: string[] = []
  try { if (existsSync(uploadsDir)) uploadedFiles = readdirSync(uploadsDir).filter(f => f !== '.gitkeep') } catch {}

  return NextResponse.json({
    screens,
    screensCount: Object.keys(screens).length,
    layoutsCount: layouts.length,
    mediaCount: media.length,
    uploadedFiles,
    mediaUrls: (media as {name:string;url:string}[]).map(m => ({ name: m.name, url: m.url })),
  })
}
