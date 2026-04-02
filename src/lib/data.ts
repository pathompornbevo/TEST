import type {
  User, MediaFile, Playlist, Schedule, BrightSignPlayer,
  AuditLog, DisplayLayout, Zone, ScreenConfig, NXCamera
} from '@/types'

// ── Preset generator ──────────────────────────────────────────────────────────
export function generatePresetZones(preset: string): Zone[] {
  const z = (id: string, x: number, y: number, w: number, h: number): Zone =>
    ({ id, x, y, w, h, content: { type: 'empty' } })
  switch (preset) {
    case '1x1': return [z('z1',0,0,100,100)]
    case '2x1': return [z('z1',0,0,50,100), z('z2',50,0,50,100)]
    case '1x2': return [z('z1',0,0,100,50), z('z2',0,50,100,50)]
    case '2x2': return [z('z1',0,0,50,50),z('z2',50,0,50,50),z('z3',0,50,50,50),z('z4',50,50,50,50)]
    case '3x3': return Array.from({length:9},(_,i)=>z(`z${i+1}`,(i%3)*33.33,Math.floor(i/3)*33.33,33.33,33.33))
    case '4x4': return Array.from({length:16},(_,i)=>z(`z${i+1}`,(i%4)*25,Math.floor(i/4)*25,25,25))
    case '1+3': return [z('z1',0,0,75,100),z('z2',75,0,25,33.33),z('z3',75,33.33,25,33.33),z('z4',75,66.66,25,33.33)]
    case '1+5': return [z('z1',0,0,67,100),z('z2',67,0,33,20),z('z3',67,20,33,20),z('z4',67,40,33,20),z('z5',67,60,33,20),z('z6',67,80,33,20)]
    default: return []
  }
}

// ── ไม่มีข้อมูลตัวอย่าง — เริ่มต้นเปล่าทั้งหมด ────────────────────────────────
export const USERS: User[] = []
export const MEDIA: MediaFile[] = []
export const PLAYLISTS: Playlist[] = []
export const PLAYERS: BrightSignPlayer[] = []
export const SCHEDULES: Schedule[] = []
export const AUDIT_LOGS: AuditLog[] = []
export const LAYOUTS: DisplayLayout[] = []
export const NX_CAMERAS: NXCamera[] = []
export const SCREEN_TOKENS: Record<string, ScreenConfig> = {}

// ── Helpers ───────────────────────────────────────────────────────────────────
export function generateToken(): string {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const r = (n:number) => Array.from({length:n},()=>c[Math.floor(Math.random()*c.length)]).join('')
  return `bs-${r(8)}${r(6)}`
}
export function generateScreenId(): string {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return `${Date.now()}${Array.from({length:10},()=>c[Math.floor(Math.random()*c.length)]).join('')}`
}

// ── Type re-export for screens ───────────────────────────────────────────────
export type { ScreenConfig }
