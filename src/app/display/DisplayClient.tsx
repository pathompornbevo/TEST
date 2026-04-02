'use client'
import { useEffect, useState, useRef } from 'react'
import type { DisplayLayout, Zone } from '@/types'

// ── Clock ─────────────────────────────────────────────────────────────────────
function Clock() {
  const [t, setT] = useState('')
  const [d, setD] = useState('')
  useEffect(() => {
    const tick = () => {
      const n = new Date()
      setT(n.toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit', second:'2-digit' }))
      setD(n.toLocaleDateString('th-TH', { weekday:'short', day:'numeric', month:'short' }))
    }
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id)
  }, [])
  return (
    <div style={{ position:'fixed', top:10, right:16, zIndex:9999, display:'flex', alignItems:'center', gap:8, background:'rgba(0,0,0,0.6)', borderRadius:8, padding:'4px 14px' }}>
      <span style={{ color:'#fff', fontSize:18, fontWeight:700, fontFamily:'monospace' }}>{t}</span>
      <span style={{ color:'#aaa', fontSize:11 }}>{d}</span>
    </div>
  )
}

// ── Media cache ───────────────────────────────────────────────────────────────
let _mediaCache: {id:string; url:string; name?:string}[] = []

function resolveMediaUrl(mediaId: string | undefined, fallbackUrl: string | undefined, mediaName?: string): string {
  const isValid = (u?: string) => u && !u.startsWith('blob:') && u.trim().length > 0

  if (isValid(fallbackUrl) && (fallbackUrl!.startsWith('/uploads/') || fallbackUrl!.startsWith('http'))) {
    return fallbackUrl!
  }
  if (mediaId && _mediaCache.length) {
    const m = _mediaCache.find(x => x.id === mediaId)
    if (isValid(m?.url)) return m!.url
  }
  if (mediaName && _mediaCache.length) {
    const m = _mediaCache.find(x => x.name === mediaName)
    if (isValid(m?.url)) return m!.url
  }
  return isValid(fallbackUrl) ? fallbackUrl! : ''
}

// ── Camera Zone ───────────────────────────────────────────────────────────────
function CameraZone({ cameraId, name }: { cameraId: string; name: string }) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [showError, setShowError] = useState(false)
  const errCount = useRef(0)
  const cfgRef = useRef<{host:string;port:string;user:string;pass:string}|null>(null)

  const buildSrc = () => {
    const cfg = cfgRef.current
    if (!cfg?.host) return ''
    const p = new URLSearchParams({ id: cameraId, t: String(Date.now()) })
    p.set('host', cfg.host); p.set('port', cfg.port || '7001')
    p.set('user', cfg.user || 'admin'); p.set('pass', cfg.pass || '')
    return `/api/nx/snapshot?${p}`
  }

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch('/api/nx/config', { cache: 'no-store' })
        if (res.ok) {
          const d = await res.json()
          if (d.host) cfgRef.current = { host:d.host, port:d.port||'7001', user:d.username||'admin', pass:d.password||'' }
        }
      } catch {}
      if (!cfgRef.current?.host) {
        try {
          const s = JSON.parse(localStorage.getItem('ds_nx_config') ?? '{}')
          if (s.host) cfgRef.current = { host:s.host, port:s.port||'7001', user:s.username||'admin', pass:s.password||'' }
        } catch {}
      }
      const url = buildSrc()
      if (url && imgRef.current) { imgRef.current.src = url; errCount.current = 0; setShowError(false) }
    }
    init()
    const t = setInterval(() => {
      if (imgRef.current && cfgRef.current?.host) imgRef.current.src = buildSrc()
    }, 2500)
    return () => clearInterval(t)
  }, [cameraId])

  return (
    <div style={{ width:'100%', height:'100%', background:'#000', position:'relative' }}>
      <img ref={imgRef} alt={name}
        style={{ width:'100%', height:'100%', objectFit:'cover', display: showError ? 'none' : 'block' }}
        onError={() => { errCount.current++; if (errCount.current > 2) setShowError(true) }}
        onLoad={() => { errCount.current = 0; setShowError(false) }}
      />
      {showError && (
        <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <span style={{ color:'#333', fontSize:11 }}>⚠ {name}</span>
        </div>
      )}
      <div style={{ position:'absolute', top:6, left:8, display:'flex', alignItems:'center', gap:4, background:'rgba(0,0,0,0.7)', borderRadius:4, padding:'2px 8px' }}>
        <span style={{ width:6, height:6, borderRadius:'50%', background:'#f00', display:'inline-block', animation:'pulse 2s infinite' }}/>
        <span style={{ color:'#fff', fontSize:10, fontFamily:'monospace', letterSpacing:1 }}>LIVE</span>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
    </div>
  )
}

// ── Playlist Zone ─────────────────────────────────────────────────────────────
function PlaylistZone({ playlistId }: { playlistId: string }) {
  const [idx, setIdx] = useState(0)
  const [items, setItems] = useState<Array<{duration:number; media:{type:string;url:string;name:string}}>>([])

  useEffect(() => {
    const loadPlaylist = async () => {
      try {
        const [plRes, mediaRes] = await Promise.all([
          fetch('/api/playlists', { cache: 'no-store' }),
          fetch('/api/media/list', { cache: 'no-store' }),
        ])
        if (plRes.ok && mediaRes.ok) {
          const { playlists } = await plRes.json()
          const { media } = await mediaRes.json()
          const pl = playlists?.find((p:{id:string}) => p.id === playlistId)
          if (pl) {
            setItems((pl.items ?? []).map((item:{mediaId:string;duration:number}) => ({
              duration: item.duration,
              media: media?.find((m:{id:string}) => m.id === item.mediaId)
            })).filter((i:{media:unknown}) => i.media))
            return
          }
        }
      } catch {}
      // Fallback localStorage
      try {
        const playlists = JSON.parse(localStorage.getItem('ds_playlists') ?? '[]')
        const media = JSON.parse(localStorage.getItem('ds_media') ?? '[]')
        const pl = playlists.find((p:{id:string}) => p.id === playlistId)
        setItems((pl?.items ?? []).map((item:{mediaId:string;duration:number}) => ({
          duration: item.duration,
          media: media.find((m:{id:string}) => m.id === item.mediaId)
        })).filter((i:{media:unknown}) => i.media))
      } catch {}
    }
    loadPlaylist()
  }, [playlistId])

  useEffect(() => {
    if (items.length <= 1) return
    const dur = (items[idx]?.duration ?? 30) * 1000
    const t = setTimeout(() => setIdx(i => (i + 1) % items.length), dur)
    return () => clearTimeout(t)
  }, [idx, items])

  if (!items.length) return <div style={{ width:'100%', height:'100%', background:'#111' }}/>
  const m = items[idx]?.media
  if (!m) return null

  const resolvedUrl = (!m.url || m.url.startsWith('blob:'))
    ? resolveMediaUrl(undefined, undefined, m.name)
    : m.url

  if (m.type === 'video') {
    if (!resolvedUrl) return (
      <div style={{ width:'100%', height:'100%', background:'#111', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <span style={{ color:'#444', fontSize:11 }}>⚠ วิดีโอหมดอายุ — อัปโหลดใหม่</span>
      </div>
    )
    return <video key={resolvedUrl} autoPlay muted playsInline loop style={{ width:'100%', height:'100%', objectFit:'cover' }}><source src={resolvedUrl}/></video>
  }
  if (m.type === 'image') return <img key={idx} src={resolvedUrl || m.url} alt={m.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
  return <div style={{ width:'100%', height:'100%', background:'#111' }}/>
}

// ── Video Zone ────────────────────────────────────────────────────────────────
function VideoZone({ zone }: { zone: Zone }) {
  const [videoUrl, setVideoUrl] = useState<string>('')
  const name = zone.content.mediaName ?? ''
  const mid  = zone.content.mediaId ?? ''

  useEffect(() => {
    const fromCache =
      _mediaCache.find(m => m.id === mid)?.url ||
      _mediaCache.find(m => m.name === name)?.url ||
      ''

    if (fromCache && !fromCache.startsWith('blob:')) {
      setVideoUrl(fromCache)
      return
    }

    const params = new URLSearchParams()
    if (name) params.set('name', name)
    if (mid)  params.set('id', mid)

    fetch(`/api/media/find?${params}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.url) setVideoUrl(d.url) })
      .catch(() => {})
  }, [name, mid])

  if (!videoUrl) return (
    <div style={{ width:'100%', height:'100%', background:'#111', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6 }}>
      <span style={{ color:'#555', fontSize:12 }}>⏳ {name || 'วิดีโอ'}</span>
    </div>
  )

  return (
    <video key={videoUrl} autoPlay muted playsInline loop
      style={{ width:'100%', height:'100%', objectFit:'cover', background:'#000' }}>
      <source src={videoUrl} type="video/mp4"/>
      <source src={videoUrl}/>
    </video>
  )
}

// ── Zone Renderer ─────────────────────────────────────────────────────────────
function ZoneRenderer({ zone }: { zone: Zone }) {
  const { type } = zone.content

  if (type === 'camera') return <CameraZone cameraId={zone.content.cameraId ?? ''} name={zone.content.cameraName ?? ''}/>

  if (type === 'media') {
    const url = resolveMediaUrl(zone.content.mediaId, zone.content.mediaUrl, zone.content.mediaName)

    if (zone.content.mediaType === 'video') return <VideoZone zone={zone}/>
    if (!url) return <div style={{ width:'100%', height:'100%', background:'#111' }}/>
    if (zone.content.mediaType === 'image') return <img src={url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
    return <iframe src={url} style={{ width:'100%', height:'100%', border:'none' }} title={zone.content.mediaName}/>
  }

  if (type === 'playlist') return <PlaylistZone playlistId={zone.content.playlistId ?? ''}/>
  if (type === 'url') return <iframe src={zone.content.url} style={{ width:'100%', height:'100%', border:'none' }} sandbox="allow-scripts allow-same-origin"/>
  return <div style={{ width:'100%', height:'100%', background:'#0a0a0a' }}/>
}

// ── Fetch layout from server ──────────────────────────────────────────────────
async function fetchLayout(screenId: string): Promise<{ layout: DisplayLayout|null; playerName: string }> {
  try {
    if (screenId.startsWith('layout-')) {
      const layoutId = screenId.replace(/^layout-/, '')
      const res = await fetch('/api/layouts-sync', { cache: 'no-store' })
      if (res.ok) {
        const { layouts } = await res.json()
        const layout = layouts?.find((l:DisplayLayout) => l.id === layoutId) ?? null
        return { layout, playerName: layout?.name ?? '' }
      }
    }
    const res = await fetch(`/api/display/screen?id=${encodeURIComponent(screenId)}`, { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      return { layout: data.layout ?? null, playerName: data.playerName ?? '' }
    }
  } catch {}
  try {
    if (screenId.startsWith('layout-')) {
      const layoutId = screenId.replace(/^layout-/, '')
      const layouts: DisplayLayout[] = JSON.parse(localStorage.getItem('ds_layouts') ?? '[]')
      const layout = layouts.find(l => l.id === layoutId) ?? null
      return { layout, playerName: layout?.name ?? '' }
    }
    const screens = JSON.parse(localStorage.getItem('ds_screens') ?? '{}')
    const screen = Object.values(screens).find((s:unknown) => (s as {screenId:string}).screenId === screenId) as {layoutId:string;playerName:string}|undefined
    if (screen) {
      const layouts: DisplayLayout[] = JSON.parse(localStorage.getItem('ds_layouts') ?? '[]')
      const layout = layouts.find(l => l.id === screen.layoutId) ?? null
      return { layout, playerName: screen.playerName ?? '' }
    }
  } catch {}
  return { layout: null, playerName: '' }
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function DisplayClient({ screenId }: { screenId: string; playerName: string; initialLayout: DisplayLayout|null }) {
  const [layout, setLayout] = useState<DisplayLayout|null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)

    // Load media cache non-blocking — zones render without waiting
    fetch('/api/media/list', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d?.media?.length) {
          _mediaCache = d.media
          try { localStorage.setItem('ds_media', JSON.stringify(d.media)) } catch {}
        } else {
          try {
            const stored = JSON.parse(localStorage.getItem('ds_media') ?? '[]')
            if (stored.length && _mediaCache.length === 0) _mediaCache = stored
          } catch {}
        }
      })
      .catch(() => {
        try {
          const stored = JSON.parse(localStorage.getItem('ds_media') ?? '[]')
          if (stored.length) _mediaCache = stored
        } catch {}
      })

    let active = true
    // FIX: track all interval IDs to prevent memory leak / double polling
    const intervalIds: ReturnType<typeof setInterval>[] = []

    const load = async () => {
      const { layout } = await fetchLayout(screenId)
      if (active) setLayout(layout)
      return !!layout
    }

    load()

    let slowMode = false
    const fastId = setInterval(async () => {
      const found = await load()
      if (found && !slowMode) {
        slowMode = true
        clearInterval(fastId)
        const slowId = setInterval(load, 30000)
        intervalIds.push(slowId)
      }
    }, 5000)
    intervalIds.push(fastId)

    return () => {
      active = false
      intervalIds.forEach(clearInterval)
    }
  }, [screenId])

  if (!mounted) return <div style={{ position:'fixed', inset:0, background:'#000' }}/>

  if (!layout) return (
    <div style={{ position:'fixed', inset:0, background:'#050505', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:16, fontFamily:'monospace' }}>
      <Clock/>
      <p style={{ color:'#555', fontSize:14 }}>⏳ รอรับ Layout จาก CMS</p>
      <p style={{ color:'#333', fontSize:11 }}>Layout Designer → บันทึก → จัดการจอ → เลือก Layout → บันทึก</p>
      <p style={{ color:'#222', fontSize:9, marginTop:8 }}>{screenId}</p>
    </div>
  )

  // Render zones immediately — no mediaReady gate
  return (
    <div style={{ position:'fixed', inset:0, background:'#000', overflow:'hidden' }}>
      <Clock/>
      {layout.zones.map(zone => (
        <div key={zone.id} style={{ position:'absolute', left:`${zone.x}%`, top:`${zone.y}%`, width:`${zone.w}%`, height:`${zone.h}%`, overflow:'hidden' }}>
          <ZoneRenderer zone={zone}/>
        </div>
      ))}
    </div>
  )
}
