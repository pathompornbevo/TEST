/**
 * Persistent store using localStorage
 * - โหลด default data แค่ครั้งแรกที่เปิดเว็บเท่านั้น (INIT_DONE flag)
 * - หลังจากนั้น localStorage เป็น source of truth ทุกอย่าง
 * - ลบแล้วหายจริง เพิ่มแล้วอยู่จริง
 */
import type { MediaFile, Playlist, DisplayLayout, NXCamera, Schedule } from '@/types'
import { MEDIA, PLAYLISTS, LAYOUTS, NX_CAMERAS, SCREEN_TOKENS, SCHEDULES } from './data'
import type { ScreenConfig } from './data'

const INIT_KEY = 'ds_initialized_v3'

function load<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function save<T>(key: string, val: T): void {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(key, JSON.stringify(val)) } catch {}
}

/** เรียกครั้งเดียวตอน app โหลด — ถ้ายังไม่เคย init ให้ใส่ default data */
export function initStore(): void {
  if (typeof window === 'undefined') return
  if (localStorage.getItem(INIT_KEY)) return // เคย init แล้ว ไม่ต้องทำอีก

  save('ds_media',     MEDIA)
  save('ds_playlists', PLAYLISTS)
  save('ds_layouts',   LAYOUTS)
  save('ds_cameras',   NX_CAMERAS)
  save('ds_screens',   SCREEN_TOKENS)
  if (!load('ds_schedules')) save('ds_schedules', SCHEDULES)
  localStorage.setItem(INIT_KEY, '1')
}

// ── Getters (อ่านจาก localStorage เสมอ) ─────────────────────────────────────
export function getMedia():     MediaFile[]                    { return load<MediaFile[]>('ds_media') ?? [] }
export function getPlaylists(): Playlist[]                     { return load<Playlist[]>('ds_playlists') ?? [] }
export function getLayouts():   DisplayLayout[]                { return load<DisplayLayout[]>('ds_layouts') ?? [] }
export function getCameras():   NXCamera[]                     { return load<NXCamera[]>('ds_cameras') ?? [] }
export function getScreens():   Record<string, ScreenConfig>   { return load<Record<string,ScreenConfig>>('ds_screens') ?? {} }

// ── Setters (เขียนลง localStorage) ───────────────────────────────────────────
export function setMedia(v: MediaFile[]):                   void { save('ds_media', v) }
export function setPlaylists(v: Playlist[]):                void { save('ds_playlists', v) }
export function setLayouts(v: DisplayLayout[]):             void { save('ds_layouts', v) }
export function setCameras(v: NXCamera[]):                  void { save('ds_cameras', v) }
export function setScreens(v: Record<string,ScreenConfig>): void { save('ds_screens', v) }

/** รีเซ็ตทุกอย่างกลับไปเป็น default */
export function resetAll(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(INIT_KEY)
  ;['ds_media','ds_playlists','ds_layouts','ds_cameras','ds_screens','ds_schedules','ds_nx_config','ds_cameras'].forEach(k => localStorage.removeItem(k))
  window.location.reload()
}

// ── NX Config ─────────────────────────────────────────────────────────────────
export interface NXConfig {
  host: string
  port: string
  username: string
  password: string
  useHttps?: boolean
}
const DEFAULT_NX: NXConfig = { host:'192.168.1.50', port:'7001', username:'admin', password:'' }
export function getNXConfig(): NXConfig  { return load<NXConfig>('ds_nx_config') ?? DEFAULT_NX }
export function setNXConfig(v: NXConfig): void { save('ds_nx_config', v) }

// ── Schedules ─────────────────────────────────────────────────────────────────
export function getSchedules(): Schedule[]          { return load<Schedule[]>('ds_schedules') ?? SCHEDULES }
export function setScheduleStore(v: Schedule[]): void { save('ds_schedules', v) }

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string; name: string; email: string; role: string
}
export function getAuthUser(): AuthUser | null { return load<AuthUser>('ds_auth_user') }
export function setAuthUser(u: AuthUser | null): void {
  if (u) save('ds_auth_user', u)
  else { if (typeof window !== 'undefined') localStorage.removeItem('ds_auth_user') }
}
export function isLoggedIn(): boolean {
  if (typeof window === 'undefined') return false
  return !!localStorage.getItem('ds_auth_user')
}
