'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Camera, Wifi, WifiOff, RefreshCw, Maximize2, X, LayoutGrid, Grid3X3 } from 'lucide-react'
import type { NXCamera } from '@/types'

interface NXCfg { host:string; port:string; user:string; pass:string; username?:string; password?:string }

// ── Build snapshot URL using the new direct API ──────────────────────────────
function getSnapshotUrl(cameraId: string, cfg: NXCfg | null, ts: number): string {
  if (!cfg?.host) return ''
  const p = new URLSearchParams({
    id:   cameraId,
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    pass: cfg.pass,
    t:    String(ts),
  })
  return `/api/nx/snapshot?${p}`
}

// ── Live refreshing snapshot ─────────────────────────────────────────────────
function LiveSnapshot({ cameraId, name, cfg }: { cameraId:string; name:string; cfg:NXCfg|null }) {
  const [ts, setTs]       = useState(Date.now)
  const [loaded, setLoaded] = useState(false)
  const [error, setError]   = useState(false)

  useEffect(() => {
    const t = setInterval(() => { setTs(Date.now()); setLoaded(false) }, 3000)
    return () => clearInterval(t)
  }, [])

  const src = getSnapshotUrl(cameraId, cfg, ts)
  if (!src || error) return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2" style={{opacity:0.35}}>
      <WifiOff className="w-8 h-8 text-neutral-500"/>
      <span className="text-xs text-neutral-500">
        {!src ? 'ยังไม่ได้ตั้งค่า NX' : 'ไม่มีภาพ'}
      </span>
    </div>
  )

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-neutral-700 border-t-neutral-400 rounded-full animate-spin"/>
        </div>
      )}
      <img
        src={src}
        alt={name}
        className="w-full h-full object-cover"
        style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.3s' }}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
      />
    </>
  )
}

// ── Camera tile ──────────────────────────────────────────────────────────────
function CameraTile({ cam, cfg, onClick }: { cam:NXCamera; cfg:NXCfg|null; onClick:()=>void }) {
  return (
    <div className="bg-neutral-900 rounded-xl overflow-hidden group cursor-pointer" onClick={onClick}>
      <div className="relative aspect-video bg-neutral-950 flex items-center justify-center overflow-hidden">
        {cam.status === 'Online'
          ? <LiveSnapshot cameraId={cam.id} name={cam.name} cfg={cfg}/>
          : <div className="flex flex-col items-center gap-2" style={{opacity:0.35}}>
              <WifiOff className="w-7 h-7 text-neutral-600"/>
              <span className="text-xs text-neutral-600">ออฟไลน์</span>
            </div>
        }
        {cam.status === 'Online' && (
          <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded text-xs pointer-events-none"
            style={{background:'rgba(0,0,0,0.7)'}}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block"/>
            <span className="text-white text-xs font-mono">LIVE</span>
          </div>
        )}
        <div className="absolute top-2 right-2 w-7 h-7 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          style={{background:'rgba(0,0,0,0.6)'}}>
          <Maximize2 className="w-3.5 h-3.5 text-white"/>
        </div>
      </div>
      <div className="px-3 py-2 flex items-center gap-2 border-t border-neutral-800">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cam.status==='Online'?'bg-green-500':'bg-neutral-600'}`}/>
        <span className="text-xs font-medium text-neutral-200 truncate flex-1">{cam.name}</span>
        <span className="text-xs text-neutral-500 flex-shrink-0">{cam.groupName??'—'}</span>
      </div>
    </div>
  )
}

// ── Fullscreen modal ─────────────────────────────────────────────────────────
function FullscreenModal({ cam, cfg, onClose }: { cam:NXCamera; cfg:NXCfg|null; onClose:()=>void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center p-6" onClick={onClose}>
      <div className="w-full max-w-5xl" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${cam.status==='Online'?'bg-green-500 animate-pulse':'bg-neutral-600'}`}/>
            <span className="text-white font-medium">{cam.name}</span>
            {cam.groupName && <span className="text-neutral-400 text-sm">{cam.groupName}</span>}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-white/10">
            <X className="w-5 h-5"/>
          </button>
        </div>
        <div className="aspect-video bg-neutral-950 rounded-xl overflow-hidden relative">
          {cam.status==='Online'
            ? <LiveSnapshot cameraId={cam.id} name={cam.name} cfg={cfg}/>
            : <div className="w-full h-full flex items-center justify-center gap-3 text-neutral-700">
                <WifiOff className="w-16 h-16"/><span>ออฟไลน์</span>
              </div>
          }
        </div>
        <div className="mt-3 flex gap-6 text-xs text-neutral-500">
          <span><span className="text-neutral-700">รุ่น:</span> {cam.model??'—'}</span>
          <span className="truncate max-w-lg"><span className="text-neutral-700">ID:</span> <code className="font-mono">{cam.id}</code></span>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function CamerasPage() {
  const [mounted,    setMounted]    = useState(false)
  const [cameras,    setCameras]    = useState<NXCamera[]>([])
  const [cfg,        setCfg]        = useState<NXCfg|null>(null)
  const [loading,    setLoading]    = useState(false)
  const [fullscreen, setFullscreen] = useState<NXCamera|null>(null)
  const [cols,       setCols]       = useState<3|4>(3)
  const [filter,     setFilter]     = useState<'all'|'online'|'offline'>('all')
  const [refreshed,  setRefreshed]  = useState('')

  const loadCfg = useCallback((): NXCfg|null => {
    try {
      const s = JSON.parse(localStorage.getItem('ds_nx_config') ?? '{}')
      if (s.host) {
        const c = { host:s.host, port:s.port||'7001', user:s.username||'admin', pass:s.password||'', username:s.username||'admin', password:s.password||'' }
        setCfg(c)
        return c
      }
    } catch {}
    return null
  }, [])

  const fetchCameras = useCallback(async () => {
    setLoading(true)
    const c = loadCfg()
    try {
      const p = c ? `?host=${c.host}&port=${c.port}&username=${c.user}&password=${encodeURIComponent(c.pass)}` : ''
      const res = await fetch(`/api/nx/cameras${p}`)
      if (res.ok) {
        const d = await res.json()
        if (d.cameras?.length) {
          setCameras(d.cameras)
          localStorage.setItem('ds_cameras', JSON.stringify(d.cameras))
        }
      }
    } catch {}
    setLoading(false)
    setRefreshed(new Date().toLocaleTimeString('th-TH'))
  }, [loadCfg])

  useEffect(() => {
    setMounted(true)
    // Load stored cameras immediately
    try {
      const s = JSON.parse(localStorage.getItem('ds_cameras') ?? '[]')
      if (s.length) setCameras(s)
    } catch {}
    fetchCameras()
    const t = setInterval(fetchCameras, 60_000)
    return () => clearInterval(t)
  }, [fetchCameras])

  if (!mounted) return (
    <AppLayout>
      <TopBar title="มอนิเตอร์กล้องวงจรปิด" subtitle="NX Witness"/>
      <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-neutral-300 border-t-primary-600 rounded-full animate-spin"/></div>
    </AppLayout>
  )

  const online   = cameras.filter(c=>c.status==='Online').length
  const offline  = cameras.filter(c=>c.status!=='Online').length
  const filtered = cameras.filter(c=>filter==='all'||( filter==='online'?c.status==='Online':c.status!=='Online'))
  const gridCls  = cols===3 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'

  return (
    <AppLayout>
      <TopBar title="มอนิเตอร์กล้องวงจรปิด" subtitle="NX Witness">
        <button onClick={fetchCameras} disabled={loading} className="btn btn-secondary btn-sm gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading?'animate-spin':''}`}/>รีเฟรช
        </button>
      </TopBar>

      <div className="p-7 space-y-4">
        {/* Status bar */}
        <div className="card p-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-sm font-medium"><span className="w-2.5 h-2.5 rounded-full bg-green-500"/>ออนไลน์ <strong>{online}</strong></span>
            <span className="flex items-center gap-1.5 text-sm font-medium"><span className="w-2.5 h-2.5 rounded-full bg-neutral-400"/>ออฟไลน์ <strong>{offline}</strong></span>
            {refreshed && <span className="text-xs text-neutral-400">อัปเดต {refreshed}</span>}
            {cfg && <span className="text-xs font-mono text-green-600 bg-green-50 px-2 py-0.5 rounded-lg">{cfg.host}:{cfg.port}</span>}
          </div>
          <div className="flex-1"/>
          {/* Filter */}
          <div className="flex gap-1 bg-neutral-100 p-1 rounded-xl">
            {(['all','online','offline'] as const).map(f=>(
              <button key={f} onClick={()=>setFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${filter===f?'bg-white shadow-sm text-neutral-900':'text-neutral-500 hover:text-neutral-700'}`}>
                {f==='all'?'ทั้งหมด':f==='online'?'ออนไลน์':'ออฟไลน์'}
              </button>
            ))}
          </div>
          {/* Grid size */}
          <div className="flex items-center gap-1 border border-neutral-200 rounded-xl p-1">
            <button onClick={()=>setCols(3)} className={`p-1.5 rounded-lg transition-colors ${cols===3?'bg-primary-50 text-primary-600':'text-neutral-400'}`}><LayoutGrid className="w-4 h-4"/></button>
            <button onClick={()=>setCols(4)} className={`p-1.5 rounded-lg transition-colors ${cols===4?'bg-primary-50 text-primary-600':'text-neutral-400'}`}><Grid3X3 className="w-4 h-4"/></button>
          </div>
        </div>

        {/* No NX config warning */}
        {!cfg && (
          <div className="card p-4 border-l-4 border-l-amber-400 bg-amber-50">
            <p className="text-sm font-semibold text-amber-800">⚠️ ยังไม่ได้ตั้งค่า NX Server</p>
            <p className="text-xs text-amber-700 mt-1">ไปที่ <strong>ตั้งค่า → NX กล้อง CCTV</strong> → ใส่ IP, Password → กด <strong>"โหลดกล้องจาก NX"</strong> → <strong>"บันทึก"</strong></p>
          </div>
        )}

        {/* Camera grid */}
        {filtered.length > 0 ? (
          <div className={`grid ${gridCls} gap-4`}>
            {filtered.map(cam=>(
              <CameraTile key={cam.id} cam={cam} cfg={cfg} onClick={()=>setFullscreen(cam)}/>
            ))}
          </div>
        ) : (
          <div className="card p-16 flex flex-col items-center gap-3 text-neutral-400">
            <Camera className="w-12 h-12 opacity-30"/>
            <p className="text-sm">{cameras.length===0?'ยังไม่มีกล้อง — โหลดจาก NX ก่อน':'ไม่มีกล้องในกลุ่มนี้'}</p>
          </div>
        )}

        {/* Table */}
        {cameras.length > 0 && (
          <div className="card overflow-hidden">
            <div className="px-5 py-3 border-b border-neutral-100">
              <span className="text-sm font-semibold flex items-center gap-2"><Camera className="w-4 h-4 text-neutral-400"/>สถานะกล้องทั้งหมด ({cameras.length})</span>
            </div>
            <table className="w-full tbl">
              <thead><tr><th>ชื่อกล้อง</th><th>กลุ่ม</th><th>รุ่น</th><th>สถานะ</th></tr></thead>
              <tbody>
                {cameras.map(cam=>(
                  <tr key={cam.id} className="cursor-pointer" onClick={()=>setFullscreen(cam)}>
                    <td className="font-medium">{cam.name}</td>
                    <td className="text-neutral-500">{cam.groupName??'—'}</td>
                    <td className="text-neutral-500">{cam.model??'—'}</td>
                    <td>
                      <span className={`flex items-center gap-1.5 text-xs font-medium w-fit ${cam.status==='Online'?'text-green-600':'text-neutral-400'}`}>
                        {cam.status==='Online'?<Wifi className="w-3 h-3"/>:<WifiOff className="w-3 h-3"/>}
                        {cam.status==='Online'?'ออนไลน์':'ออฟไลน์'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {fullscreen && <FullscreenModal cam={fullscreen} cfg={cfg} onClose={()=>setFullscreen(null)}/>}
    </AppLayout>
  )
}
