/**
 * Server-side screens store using in-memory + file backup
 * Accessible by ALL clients via API - not localStorage
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = join(process.cwd(), '.data')
const SCREENS_FILE = join(DATA_DIR, 'screens.json')
const LAYOUTS_FILE = join(DATA_DIR, 'layouts.json')

interface ScreenRecord {
  token: string
  screenId: string
  layoutId: string
  playerName: string
  playerIp?: string
  location?: string
  updatedAt: string
}

interface LayoutRecord {
  id: string
  name: string
  zones: unknown[]
  preset: string
  status: string
  updatedAt: string
}

// In-memory cache
let screensCache: Record<string, ScreenRecord> | null = null
let layoutsCache: LayoutRecord[] | null = null

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

export function getScreens(): Record<string, ScreenRecord> {
  if (screensCache) return screensCache
  ensureDir()
  try {
    if (existsSync(SCREENS_FILE)) {
      screensCache = JSON.parse(readFileSync(SCREENS_FILE, 'utf8'))
      return screensCache!
    }
  } catch {}
  screensCache = {}
  return screensCache
}

export function saveScreens(data: Record<string, ScreenRecord>) {
  screensCache = data
  ensureDir()
  try { writeFileSync(SCREENS_FILE, JSON.stringify(data, null, 2)) } catch {}
}

export function getLayouts(): LayoutRecord[] {
  if (layoutsCache) return layoutsCache
  ensureDir()
  try {
    if (existsSync(LAYOUTS_FILE)) {
      layoutsCache = JSON.parse(readFileSync(LAYOUTS_FILE, 'utf8'))
      return layoutsCache!
    }
  } catch {}
  layoutsCache = []
  return layoutsCache
}

export function saveLayouts(data: LayoutRecord[]) {
  layoutsCache = data
  ensureDir()
  try { writeFileSync(LAYOUTS_FILE, JSON.stringify(data, null, 2)) } catch {}
}

// Invalidate cache (call after save from API)
export function invalidateCache() {
  screensCache = null
  layoutsCache = null
}
