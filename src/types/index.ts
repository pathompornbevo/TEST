// ─── Core types ──────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'content_manager' | 'scheduler' | 'viewer'

export interface User {
  id: string; name: string; email: string; role: UserRole
  active: boolean; createdAt: string; lastLogin?: string
}

export type MediaType = 'video' | 'image' | 'audio' | 'document' | '3d' | 'stream' | 'html5'

export interface MediaFile {
  id: string; name: string; type: MediaType; url: string
  thumbnailUrl?: string; size: number; duration?: number
  width?: number; height?: number; tags: string[]; category?: string
  version: number; uploadedBy: string; uploadedAt: string; updatedAt: string
}

export interface PlaylistItem {
  id: string; mediaId: string; duration: number; order: number
  transition?: 'none' | 'fade' | 'slide'
}

export interface Playlist {
  id: string; name: string; description?: string
  items: PlaylistItem[]; totalDuration: number
  createdBy: string; createdAt: string; updatedAt: string; tags: string[]
}

export type RecurrenceType = 'once' | 'daily' | 'weekly' | 'monthly'

export interface Schedule {
  id: string; name: string; layoutId?: string; playlistId: string; playerIds: string[]
  startDate: string; endDate?: string; startTime: string; endTime: string
  recurrence: RecurrenceType; daysOfWeek?: number[]; priority: number
  active: boolean; createdBy: string; createdAt: string
}

export type PlayerStatus = 'online' | 'offline' | 'error'

export interface BrightSignPlayer {
  id: string; name: string; serialNumber: string; model: string
  ipAddress: string; port: number; groupId?: string; status: PlayerStatus
  currentMedia?: string; firmwareVersion?: string
  storageUsed?: number; storageTotal?: number; uptime?: number
  lastSeen?: string; location?: string; resolution?: string; tags: string[]
}

export interface AuditLog {
  id: string; userId: string; action: string; target?: string
  detail: string; ipAddress?: string; timestamp: string; success: boolean
}

// ─── Layout / Zone types ──────────────────────────────────────────────────────

export type ZoneContentType = 'empty' | 'media' | 'playlist' | 'camera' | 'url' | 'stream'

export interface ZoneContent {
  type: ZoneContentType
  mediaId?: string; mediaName?: string; mediaUrl?: string; mediaType?: MediaType
  playlistId?: string; playlistName?: string
  cameraId?: string; cameraName?: string; cameraStreamUrl?: string
  url?: string; label?: string
}

export interface Zone {
  id: string; x: number; y: number; w: number; h: number
  content: ZoneContent; label?: string; zIndex?: number; objectFit?: 'contain'|'cover'|'fill'|'fullscreen'
}

export type LayoutPreset = '1x1'|'2x1'|'1x2'|'2x2'|'3x3'|'4x4'|'1+3'|'1+5'|'custom'

export interface DisplayLayout {
  id: string; name: string; description?: string
  preset: LayoutPreset; targetResolution: string
  zones: Zone[]; playerIds: string[]
  publishMode: 'url' | 'manifest' | 'both'
  createdBy: string; createdAt: string; updatedAt: string
  status: 'draft' | 'published' | 'archived'
}

// ─── Screen / Token types ─────────────────────────────────────────────────────

export interface ScreenConfig {
  screenId: string; layoutId: string; playerName: string
  playerIp?: string; location?: string; lastSeen?: string
}

// ─── NX Camera ────────────────────────────────────────────────────────────────

export interface NXCamera {
  id: string; name: string; status: 'Online' | 'Offline'
  model?: string; vendor?: string; groupName?: string
}