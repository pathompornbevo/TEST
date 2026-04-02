import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DATA_DIR = join(process.cwd(), '.data')
const SCHED_FILE = join(DATA_DIR, 'schedules.json')

function ensureDir() { if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true }) }

interface Schedule {
  id: string; name: string; screenId?: string; layoutId: string
  days: number[]; startTime: string; endTime: string; active: boolean
}

function getSchedules(): Schedule[] {
  ensureDir()
  try { if (existsSync(SCHED_FILE)) return JSON.parse(readFileSync(SCHED_FILE, 'utf8')) } catch {}
  return []
}

// GET /api/schedule?screenId=xxx → returns layoutId to show right now
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const screenId = searchParams.get('screenId') ?? ''
  
  const schedules = getSchedules()
  const now = new Date()
  const dayOfWeek = now.getDay() // 0=Sun, 1=Mon...
  const hhmm = now.getHours() * 100 + now.getMinutes() // e.g. 930 = 09:30

  const toHHMM = (s: string) => { const [h,m] = s.split(':').map(Number); return h*100+m }

  // Find active schedule for this screen at current time
  const match = schedules.find(s => {
    if (!s.active) return false
    if (screenId && s.screenId && s.screenId !== screenId) return false
    if (!s.days.includes(dayOfWeek)) return false
    const start = toHHMM(s.startTime)
    const end = toHHMM(s.endTime)
    return hhmm >= start && hhmm < end
  })

  return NextResponse.json({ layoutId: match?.layoutId ?? null, matched: !!match })
}

export async function POST(req: Request) {
  const { schedules } = await req.json()
  ensureDir()
  writeFileSync(SCHED_FILE, JSON.stringify(schedules, null, 2))
  return NextResponse.json({ success: true })
}
