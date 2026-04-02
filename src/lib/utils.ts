import type { UserRole, PlayerStatus, MediaType } from '@/types'

export function cn(...c: (string|boolean|undefined|null)[]): string {
  return c.filter(Boolean).join(' ')
}

export function formatBytes(b: number): string {
  if (!b) return '0 B'
  const k = 1024, s = ['B','KB','MB','GB','TB']
  const i = Math.floor(Math.log(b)/Math.log(k))
  return `${(b/Math.pow(k,i)).toFixed(1)} ${s[i]}`
}

export function formatDuration(s: number): string {
  if (s < 60) return `${s} วิ`
  const m = Math.floor(s/60), sec = s%60
  if (m < 60) return `${m}:${String(sec).padStart(2,'0')}`
  return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
}

export function formatDateThai(d: string): string {
  return new Date(d).toLocaleDateString('th-TH',{year:'numeric',month:'short',day:'numeric'})
}

export function formatDateTimeThai(d: string): string {
  return new Date(d).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})
}

export function formatUptime(s: number): string {
  if (!s) return '—'
  const d=Math.floor(s/86400), h=Math.floor((s%86400)/3600), m=Math.floor((s%3600)/60)
  if (d>0) return `${d}ว ${h}ชม.`
  if (h>0) return `${h}ชม. ${m}นาที`
  return `${m} นาที`
}

export function storagePct(used=0, total=1): number {
  return total ? Math.round((used/total)*100) : 0
}

export const ROLE_LABEL: Record<UserRole,string> = {
  admin:'ผู้ดูแลระบบ', content_manager:'ผู้จัดการเนื้อหา',
  scheduler:'ผู้กำหนดตาราง', viewer:'ผู้ชม',
}
export const ROLE_COLOR: Record<UserRole,string> = {
  admin:'bg-red-100 text-red-700', content_manager:'bg-blue-100 text-blue-700',
  scheduler:'bg-green-100 text-green-700', viewer:'bg-gray-100 text-gray-600',
}
export const STATUS_LABEL: Record<PlayerStatus,string> = {
  online:'ออนไลน์', offline:'ออฟไลน์', error:'ข้อผิดพลาด',
}
export const STATUS_COLOR: Record<PlayerStatus,string> = {
  online:'bg-green-100 text-green-700', offline:'bg-gray-100 text-gray-500', error:'bg-red-100 text-red-600',
}
export const STATUS_DOT: Record<PlayerStatus,string> = {
  online:'bg-green-500', offline:'bg-gray-400', error:'bg-red-500',
}
export const MEDIA_ICON: Record<MediaType,string> = {
  video:'🎬', image:'🖼️', audio:'🎵', document:'📄', '3d':'🧊', stream:'📡', html5:'🌐',
}
export const MEDIA_LABEL: Record<MediaType,string> = {
  video:'วิดีโอ', image:'รูปภาพ', audio:'เสียง', document:'เอกสาร', '3d':'สามมิติ', stream:'สตรีม', html5:'HTML5',
}
