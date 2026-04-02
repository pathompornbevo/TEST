'use client'
import { useState, useEffect } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Monitor, FolderOpen, LayoutTemplate, Camera, Activity, Wifi, WifiOff, RefreshCw } from 'lucide-react'

function formatBytes(b: number) {
  if (b > 1073741824) return `${(b/1073741824).toFixed(1)} GB`
  if (b > 1048576) return `${(b/1048576).toFixed(1)} MB`
  return `${Math.round(b/1024)} KB`
}

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 30)  return 'เมื่อกี้'
  if (diff < 60)  return `${diff} วิที่แล้ว`
  if (diff < 3600) return `${Math.floor(diff/60)} นาทีที่แล้ว`
  return `${Math.floor(diff/3600)} ชม.ที่แล้ว`
}

interface Screen { token:string; screenId:string; playerName:string; playerIp?:string; location?:string; layoutId:string; updatedAt:string }

export default function DashboardPage() {
  const [screens, setScreens] = useState<Screen[]>([])
  const [media, setMedia]     = useState<{size:number; type:string}[]>([])
  const [layouts, setLayouts] = useState<unknown[]>([])
  const [cameras, setCameras] = useState<unknown[]>([])
  const [now, setNow]         = useState(Date.now())
  const [loading, setLoading] = useState(true)
  const [dateStr, setDateStr] = useState('') // ← fix hydration: ไม่ render date ฝั่ง server

  const loadScreens = () => {
    fetch('/api/screens').then(r=>r.ok?r.json():null).then(d=>{
      if (d?.screens) setScreens(Object.values(d.screens))
      setLoading(false)
    }).catch(()=>setLoading(false))
  }

  useEffect(() => {
    // set date only on client
    setDateStr(new Date().toLocaleDateString('th-TH',{weekday:'long',year:'numeric',month:'long',day:'numeric'}))
    loadScreens()
    try { setMedia(JSON.parse(localStorage.getItem('ds_media') ?? '[]')) } catch {}
    try { setLayouts(JSON.parse(localStorage.getItem('ds_layouts') ?? '[]')) } catch {}
    try { setCameras(JSON.parse(localStorage.getItem('ds_cameras') ?? '[]')) } catch {}
    const t1 = setInterval(loadScreens, 10_000)
    const t2 = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(t1); clearInterval(t2) }
  }, [])

  const isOnline = (s: Screen) => (now - new Date(s.updatedAt).getTime()) < 120_000
  const onlineCount  = screens.filter(isOnline).length
  const offlineCount = screens.length - onlineCount

  return (
    <AppLayout>
      <TopBar title="แดชบอร์ด" subtitle={dateStr}>
        <button onClick={loadScreens} className="btn btn-secondary btn-sm gap-1.5">
          <RefreshCw className="w-3.5 h-3.5"/>รีเฟรช
        </button>
      </TopBar>
      <div className="p-7 space-y-5">

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label:'จอออนไลน์', value: onlineCount, sub: `ออฟไลน์ ${offlineCount} จอ`, icon: Monitor, color:'text-green-600', bg:'bg-green-50' },
            { label:'สื่อในคลัง', value: media.length, sub: formatBytes(media.reduce((s,m)=>s+(m as {size:number}).size,0)), icon: FolderOpen, color:'text-amber-600', bg:'bg-amber-50' },
            { label:'Layout', value: layouts.length, sub: `${layouts.length} layout`, icon: LayoutTemplate, color:'text-purple-600', bg:'bg-purple-50' },
            { label:'กล้อง CCTV', value: cameras.length, sub: `${cameras.length} ตัว`, icon: Camera, color:'text-blue-600', bg:'bg-blue-50' },
          ].map(s => (
            <div key={s.label} className="card p-5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${s.bg}`}>
                <s.icon className={`w-4 h-4 ${s.color}`}/>
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-sm font-medium text-neutral-700 mt-0.5">{s.label}</p>
              <p className="text-xs text-neutral-400">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Real-time screen status */}
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-neutral-400"/>
              สถานะจอแสดงผล ({screens.length})
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse inline-block ml-1"/>
            </h3>
            <span className="text-xs text-neutral-400">อัปเดตทุก 10 วินาที</span>
          </div>
          {loading ? (
            <div className="py-12 text-center text-neutral-400 text-sm">กำลังโหลด...</div>
          ) : screens.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 text-sm">
              <Monitor className="w-8 h-8 mx-auto mb-2 opacity-30"/>
              ยังไม่มีจอ — ไปที่ จัดการจอ เพื่อเพิ่ม BrightSign
            </div>
          ) : (
            <div className="divide-y divide-neutral-50">
              {screens.map(s => {
                const online = isOnline(s)
                return (
                  <div key={s.token} className="flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-50">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${online ? 'bg-green-50' : 'bg-neutral-100'}`}>
                      {online
                        ? <Wifi className="w-4 h-4 text-green-500"/>
                        : <WifiOff className="w-4 h-4 text-neutral-400"/>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-neutral-800 truncate">{s.playerName}</p>
                      <p className="text-xs text-neutral-400">{s.playerIp ?? '—'} · {s.location ?? '—'}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${online ? 'bg-green-100 text-green-700' : 'bg-neutral-100 text-neutral-500'}`}>
                        {online ? '● ออนไลน์' : '○ ออฟไลน์'}
                      </span>
                      <p className="text-xs text-neutral-300 mt-1">{timeAgo(s.updatedAt)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {l:'คลังสื่อ', d:'อัปโหลด/จัดการสื่อ', icon:FolderOpen, href:'/media'},
            {l:'Layout Designer', d:'ออกแบบหน้าจอ', icon:LayoutTemplate, href:'/layout-designer'},
            {l:'จัดการจอ', d:'เพิ่ม/ตั้งค่า BrightSign', icon:Monitor, href:'/screens'},
            {l:'มอนิเตอร์กล้อง', d:'ดูกล้อง CCTV สด', icon:Camera, href:'/cameras'},
          ].map(q => (
            <a key={q.l} href={q.href} className="card p-4 hover:shadow-md transition-all group">
              <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center mb-2 group-hover:bg-primary-100 transition-colors">
                <q.icon className="w-4 h-4 text-primary-600"/>
              </div>
              <p className="text-sm font-semibold text-neutral-800">{q.l}</p>
              <p className="text-xs text-neutral-400 mt-0.5">{q.d}</p>
            </a>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}