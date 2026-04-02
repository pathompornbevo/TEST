import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = join(process.cwd(), '.data')
const SCREENS_FILE = join(DATA_DIR, 'screens.json')

export interface ScreenRecord {
  token: string
  screenId: string
  layoutId: string
  playerName: string
  playerIp?: string
  location?: string
  updatedAt: string
}

let cache: Record<string, ScreenRecord> | null = null

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

export function getScreens(): Record<string, ScreenRecord> {
  ensureDir()
  try {
    if (existsSync(SCREENS_FILE)) {
      return JSON.parse(readFileSync(SCREENS_FILE, 'utf8'))
    }
  } catch {}
  return {}
}

export function saveScreens(data: Record<string, ScreenRecord>) {
  ensureDir()
  try { writeFileSync(SCREENS_FILE, JSON.stringify(data, null, 2)) } catch {}
}

export function generateToken(): string {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const r = (n: number) => Array.from({length:n}, () => c[Math.floor(Math.random()*c.length)]).join('')
  return `bs-${r(8)}${r(6)}`
}

export function generateScreenId(): string {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return `${Date.now()}${Array.from({length:10}, () => c[Math.floor(Math.random()*c.length)]).join('')}`
}
