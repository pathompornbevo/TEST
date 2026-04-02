'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Plus, Eye, Send, Trash2, Save, LayoutTemplate, Camera, Film, Globe, ListVideo, ChevronRight, Layers, GripVertical, X, Check, Zap } from 'lucide-react'
import { generatePresetZones } from '@/lib/data'
import { useLayouts } from '@/lib/useStore'
import { useSaveToast } from '@/components/ui/SaveToast'
import type { DisplayLayout, Zone, ZoneContent, LayoutPreset } from '@/types'

const PRESETS: { id: LayoutPreset; label: string }[] = [
  {id:'1x1',label:'1×1'},{id:'2x1',label:'2×1'},{id:'1x2',label:'1×2'},
  {id:'2x2',label:'2×2'},{id:'3x3',label:'3×3'},{id:'4x4',label:'4×4'},
  {id:'1+3',label:'1+3'},{id:'1+5',label:'1+5'},
]

const ZONE_COLORS: Record<string,{bg:string;border:string;text:string;dot:string;label:string}> = {
  camera:   {bg:'#052e16', border:'#16a34a', text:'#4ade80', dot:'#22c55e', label:'กล้อง'},
  media:    {bg:'#0c1a3a', border:'#2563eb', text:'#60a5fa', dot:'#3b82f6', label:'สื่อ'},
  playlist: {bg:'#1e0a3a', border:'#7c3aed', text:'#a78bfa', dot:'#8b5cf6', label:'Playlist'},
  url:      {bg:'#2a1200', border:'#d97706', text:'#fbbf24', dot:'#f59e0b', label:'URL'},
  empty:    {bg:'#111827', border:'#374151', text:'#9ca3af', dot:'#4b5563', label:'ว่าง'},
}

const ZONE_ICON = (t:string) => ({
  camera:   <Camera className="w-5 h-5" style={{color:'#4ade80'}}/>,
  media:    <Film className="w-5 h-5" style={{color:'#60a5fa'}}/>,
  playlist: <ListVideo className="w-5 h-5" style={{color:'#a78bfa'}}/>,
  url:      <Globe className="w-5 h-5" style={{color:'#fbbf24'}}/>,
}[t] ?? <Plus className="w-5 h-5" style={{color:'#6b7280'}}/>)

// ── ContentPicker ─────────────────────────────────────────────────────────────
function ContentPicker({ onSelect, onClose }: { onSelect:(c:ZoneContent)=>void; onClose:()=>void }) {
  const [tab, setTab] = useState<'media'|'playlist'|'camera'|'url'>('media')
  const [urlVal, setUrlVal] = useState('')
  const [mediaList, setMediaList]       = useState<import('@/types').MediaFile[]>([])
  const [playlistList, setPlaylistList] = useState<import('@/types').Playlist[]>([])
  const [cameras, setCameras]           = useState<import('@/types').NXCamera[]>([])
  const [loadingCams, setLoadingCams]   = useState(false)

  useEffect(() => {
    try { setMediaList(JSON.parse(localStorage.getItem('ds_media') ?? '[]')) } catch {}
    try { setPlaylistList(JSON.parse(localStorage.getItem('ds_playlists') ?? '[]')) } catch {}
    try { const s = JSON.parse(localStorage.getItem('ds_cameras') ?? '[]'); if(s.length) setCameras(s) } catch {}
  }, [])

  useEffect(() => {
    if (tab === 'camera' && cameras.length === 0) {
      setLoadingCams(true)
      const cfg = (() => { try { return JSON.parse(localStorage.getItem('ds_nx_config') ?? '{}') } catch { return {} } })()
      const params = cfg.host ? `?host=${cfg.host}&port=${cfg.port||7001}&username=${cfg.username||'admin'}&password=${encodeURIComponent(cfg.password||'')}` : ''
      fetch(`/api/nx/cameras${params}`).then(r=>r.ok?r.json():null).then(d=>{ if(d?.cameras?.length) setCameras(d.cameras); setLoadingCams(false) }).catch(()=>setLoadingCams(false))
    }
  }, [tab])

  const TABS = [{id:'media' as const,l:'🎬 สื่อ'},{id:'playlist' as const,l:'▶ Playlist'},{id:'camera' as const,l:'📷 กล้อง'},{id:'url' as const,l:'🌐 URL'}]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[78vh] flex flex-col overflow-hidden" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <div><h2 className="font-bold text-neutral-900">เลือกเนื้อหาสำหรับโซน</h2><p className="text-xs text-neutral-400 mt-0.5">กำหนดสิ่งที่จะแสดงในโซนนี้</p></div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center transition-colors"><X className="w-4 h-4 text-neutral-500"/></button>
        </div>
        <div className="flex gap-1 px-4 pt-3 border-b border-neutral-100">
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-t-xl transition-all -mb-px border-b-2 ${tab===t.id?'text-primary-700 border-primary-500 bg-primary-50':'text-neutral-400 border-transparent hover:text-neutral-600'}`}>
              {t.l}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {tab==='media' && (mediaList.length===0
            ? <div className="flex flex-col items-center justify-center py-14 gap-3 text-neutral-400"><span className="text-4xl">📭</span><p className="text-sm font-medium">ยังไม่มีสื่อในคลัง</p><p className="text-xs text-neutral-300">ไปที่ คลังสื่อ แล้วอัปโหลดไฟล์ก่อน</p></div>
            : <div className="grid grid-cols-3 gap-2.5">
                {mediaList.map(m=>(
                  <button key={m.id} onClick={()=>onSelect({type:'media',mediaId:m.id,mediaName:m.name,mediaUrl:m.url,mediaType:m.type})}
                    className="text-left border-2 border-neutral-100 rounded-xl overflow-hidden hover:border-primary-400 hover:shadow-md transition-all group">
                    <div className="aspect-video bg-neutral-100 flex items-center justify-center overflow-hidden relative">
                      {m.type==='image'&&m.url?.startsWith('data:') ? <img src={m.url} alt={m.name} className="w-full h-full object-cover"/> : <span className="text-3xl opacity-30">🎬</span>}
                      <div className="absolute inset-0 bg-primary-600/0 group-hover:bg-primary-600/10 transition-all flex items-center justify-center"><Check className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 drop-shadow-lg transition-all"/></div>
                    </div>
                    <div className="p-2"><p className="text-xs font-medium truncate text-neutral-700">{m.name}</p></div>
                  </button>
                ))}
              </div>
          )}
          {tab==='playlist' && <div className="space-y-2">
            {playlistList.length===0
              ? <div className="flex flex-col items-center justify-center py-14 gap-3 text-neutral-400"><span className="text-4xl">📋</span><p className="text-sm">ยังไม่มี Playlist</p></div>
              : playlistList.map(pl=>(
                <button key={pl.id} onClick={()=>onSelect({type:'playlist',playlistId:pl.id,playlistName:pl.name})}
                  className="w-full text-left flex items-center gap-3 p-3.5 border-2 border-neutral-100 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all group">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0"><ListVideo className="w-4 h-4 text-purple-600"/></div>
                  <div className="flex-1"><p className="text-sm font-semibold text-neutral-800">{pl.name}</p><p className="text-xs text-neutral-400">{pl.items.length} รายการ</p></div>
                  <Check className="w-4 h-4 text-purple-400 opacity-0 group-hover:opacity-100 transition-all"/>
                </button>
              ))
            }
          </div>}
          {tab==='camera' && <div className="space-y-2">
            {loadingCams ? <div className="py-12 text-center text-neutral-400 text-sm">กำลังโหลดกล้อง...</div>
              : cameras.length===0
              ? <div className="flex flex-col items-center justify-center py-14 gap-3 text-neutral-400"><span className="text-4xl">📷</span><p className="text-sm">ยังไม่มีกล้อง</p><p className="text-xs text-neutral-300">ตั้งค่า → NX กล้อง CCTV</p></div>
              : cameras.map(cam=>(
                <button key={cam.id} onClick={()=>onSelect({type:'camera',cameraId:cam.id,cameraName:cam.name,cameraStreamUrl:`/api/nx/stream/${cam.id}/hls`})}
                  className="w-full text-left flex items-center gap-3 p-3.5 border-2 border-neutral-100 rounded-xl hover:border-green-400 hover:bg-green-50 transition-all group">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${cam.status==='Online'?'bg-green-100':'bg-neutral-100'}`}><Camera className={`w-4 h-4 ${cam.status==='Online'?'text-green-600':'text-neutral-400'}`}/></div>
                  <div className="flex-1"><p className="text-sm font-semibold text-neutral-800">{cam.name}</p><p className="text-xs text-neutral-400">{cam.model} · {cam.groupName}</p></div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${cam.status==='Online'?'bg-green-100 text-green-700':'bg-neutral-100 text-neutral-500'}`}>{cam.status==='Online'?'● ออนไลน์':'○ ออฟไลน์'}</span>
                </button>
              ))
            }
          </div>}
          {tab==='url' && <div className="space-y-4">
            <div><label className="label text-xs">URL เว็บเพจ</label><input value={urlVal} onChange={e=>setUrlVal(e.target.value)} placeholder="https://..." className="input"/></div>
            <div className="space-y-1.5">
              {[{l:'กรมอุตุนิยมวิทยา',u:'https://www.tmd.go.th'},{l:'รัฐบาลไทย',u:'https://www.thaigov.go.th'}].map(s=>(
                <button key={s.u} onClick={()=>setUrlVal(s.u)} className="w-full text-left flex items-center gap-2 px-3 py-2.5 border border-neutral-200 rounded-xl hover:border-orange-300 hover:bg-orange-50 text-sm transition-all">
                  <Globe className="w-3.5 h-3.5 text-orange-400"/><span className="text-neutral-600">{s.l}</span>
                </button>
              ))}
            </div>
            <button disabled={!urlVal} onClick={()=>onSelect({type:'url',url:urlVal,label:urlVal})} className="w-full btn btn-primary justify-center">ใช้ URL นี้</button>
          </div>}
        </div>
      </div>
    </div>
  )
}

// ── PublishModal ──────────────────────────────────────────────────────────────
function PublishModal({ layout, serverUrl, onClose }: { layout:DisplayLayout; serverUrl:string; onClose:()=>void }) {
  const [copied, setCopied] = useState(false)
  const displayUrl = `${serverUrl}/display?screen=layout-${layout.id}`
  const copy = () => { navigator.clipboard.writeText(displayUrl); setCopied(true); setTimeout(()=>setCopied(false),2000) }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)', backdropFilter:'blur(4px)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="font-bold text-neutral-900">เผยแพร่ Layout</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center"><X className="w-4 h-4 text-neutral-500"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3 p-4 bg-primary-50 rounded-xl border border-primary-100">
            <div className="w-9 h-9 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0"><LayoutTemplate className="w-4 h-4 text-primary-600"/></div>
            <div><p className="text-sm font-bold text-neutral-800">{layout.name}</p><p className="text-xs text-neutral-400">{layout.zones.length} โซน</p></div>
          </div>
          <div>
            <label className="label text-xs mb-1.5">Display URL สำหรับ BrightSign</label>
            <div className="flex items-center gap-2 p-3 bg-neutral-50 border border-neutral-200 rounded-xl">
              <code className="flex-1 text-xs text-primary-700 truncate">{displayUrl}</code>
              <button onClick={copy} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${copied?'bg-green-100 text-green-700':'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50'}`}>{copied?'✓ คัดลอก':'คัดลอก'}</button>
              <a href={`/display?screen=layout-${layout.id}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg text-xs font-bold text-primary-600 bg-primary-50 hover:bg-primary-100">เปิด↗</a>
            </div>
          </div>
          <button onClick={onClose} className="w-full btn btn-secondary justify-center">ปิด</button>
        </div>
      </div>
    </div>
  )
}

// ── ZoneBox ───────────────────────────────────────────────────────────────────
function ZoneBox({ zone, selected, canvasW, canvasH, onSelect, onUpdate, onDelete, onPick }:
  { zone:Zone; selected:boolean; canvasW:number; canvasH:number;
    onSelect:()=>void; onUpdate:(u:Partial<Zone>)=>void; onDelete:()=>void; onPick:()=>void }) {
  const dr = useRef<{sx:number;sy:number;ox:number;oy:number}|null>(null)
  const rr = useRef<{sx:number;sy:number;ow:number;oh:number}|null>(null)

  const startDrag = useCallback((e:React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation(); onSelect()
    dr.current = {sx:e.clientX,sy:e.clientY,ox:zone.x,oy:zone.y}
    const mv = (ev:MouseEvent) => {
      if(!dr.current) return
      const dx=((ev.clientX-dr.current.sx)/canvasW)*100, dy=((ev.clientY-dr.current.sy)/canvasH)*100
      onUpdate({x:Math.max(0,Math.min(100-zone.w,Math.round((dr.current.ox+dx)*10)/10)),y:Math.max(0,Math.min(100-zone.h,Math.round((dr.current.oy+dy)*10)/10))})
    }
    const up=()=>{dr.current=null;window.removeEventListener('mousemove',mv);window.removeEventListener('mouseup',up)}
    window.addEventListener('mousemove',mv);window.addEventListener('mouseup',up)
  },[zone,canvasW,canvasH,onSelect,onUpdate])

  const startResize = useCallback((e:React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    rr.current = {sx:e.clientX,sy:e.clientY,ow:zone.w,oh:zone.h}
    const mv=(ev:MouseEvent)=>{
      if(!rr.current) return
      const dw=((ev.clientX-rr.current.sx)/canvasW)*100, dh=((ev.clientY-rr.current.sy)/canvasH)*100
      onUpdate({w:Math.max(10,Math.min(100-zone.x,Math.round((rr.current.ow+dw)*10)/10)),h:Math.max(10,Math.min(100-zone.y,Math.round((rr.current.oh+dh)*10)/10))})
    }
    const up=()=>{rr.current=null;window.removeEventListener('mousemove',mv);window.removeEventListener('mouseup',up)}
    window.addEventListener('mousemove',mv);window.addEventListener('mouseup',up)
  },[zone,canvasW,canvasH,onUpdate])

  const c = ZONE_COLORS[zone.content.type] ?? ZONE_COLORS.empty
  const has = zone.content.type !== 'empty'
  const name = zone.content.cameraName??zone.content.mediaName??zone.content.playlistName??zone.content.label??zone.label??zone.id

  return (
    <div onMouseDown={startDrag} onClick={e=>{e.stopPropagation();onSelect()}}
      style={{
        position:'absolute',
        left:   zone.objectFit==='fullscreen'?'0':`${zone.x}%`,
        top:    zone.objectFit==='fullscreen'?'0':`${zone.y}%`,
        width:  zone.objectFit==='fullscreen'?'100%':`${zone.w}%`,
        height: zone.objectFit==='fullscreen'?'100%':`${zone.h}%`,
        zIndex: zone.objectFit==='fullscreen'?50:selected?10:1,
        cursor:'move',
        background: c.bg,
        border: `2px solid ${selected?'white':c.border}`,
        boxShadow: selected?`0 0 0 3px rgba(255,255,255,0.25), 0 0 20px rgba(255,255,255,0.05)`:'none',
        transition:'border-color 0.15s, box-shadow 0.15s',
      }}>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-2">
        {ZONE_ICON(zone.content.type)}
        <p className="text-[11px] font-semibold text-center leading-tight truncate max-w-[90%]" style={{color:c.text}}>{name}</p>
        {!has && <button onClick={e=>{e.stopPropagation();onPick()}} className="mt-1 text-[10px] px-3 py-1 rounded-full font-medium transition-all" style={{background:'rgba(255,255,255,0.1)',color:'rgba(255,255,255,0.6)',border:'1px solid rgba(255,255,255,0.15)'}}>+ กำหนดเนื้อหา</button>}
        {zone.objectFit && zone.objectFit!=='cover' && <span className="text-[9px] px-1.5 py-0.5 rounded-full mt-0.5" style={{background:'rgba(0,0,0,0.4)',color:'rgba(255,255,255,0.5)'}}>{zone.objectFit==='fullscreen'?'⛶ Full Screen':zone.objectFit==='contain'?'Fit':zone.objectFit==='fill'?'Stretch':''}</span>}
      </div>
      {selected && (
        <div className="absolute -top-9 left-0 flex items-center gap-0.5 px-1.5 py-1 rounded-lg shadow-xl" style={{background:'white',border:'1px solid #e5e7eb'}} onMouseDown={e=>e.stopPropagation()}>
          <button onClick={e=>{e.stopPropagation();onPick()}} className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-primary-600 hover:bg-primary-50 transition-all">{has?'✏️ เปลี่ยน':'+ เนื้อหา'}</button>
          <div className="w-px h-3 bg-neutral-200"/>
          <button onClick={e=>{e.stopPropagation();onDelete()}} className="p-1 rounded-md text-red-500 hover:bg-red-50 transition-all"><Trash2 className="w-3 h-3"/></button>
        </div>
      )}
      {selected && <div className="absolute bottom-1 right-5 text-[8px] font-mono px-1 rounded" style={{background:'rgba(0,0,0,0.6)',color:'rgba(255,255,255,0.7)'}}>{Math.round(zone.w)}×{Math.round(zone.h)}</div>}
      <div onMouseDown={startResize} style={{position:'absolute',bottom:0,right:0,width:16,height:16,cursor:'se-resize',zIndex:20}} className="flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity">
        <GripVertical className="w-3 h-3 text-white rotate-45"/>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function LayoutDesignerPage() {
  const [layouts, setLayouts] = useLayouts()
  const { toast, Toast } = useSaveToast()
  const [activeId, setActiveId]         = useState('')
  const [selZone, setSelZone]           = useState<string|null>(null)
  const [pickerZone, setPickerZone]     = useState<string|null>(null)
  const [showPublish, setShowPublish]   = useState(false)
  const [showPreview, setShowPreview]   = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string|null>(null)
  const [serverUrl]                     = useState('http://192.168.1.60:3001')
  const [mounted, setMounted]           = useState(false)
  const canvasRef                       = useRef<HTMLDivElement>(null)

  useEffect(()=>setMounted(true),[])

  const firstId    = layouts[0]?.id??''
  const resolvedId = activeId||firstId
  const active     = layouts.find(l=>l.id===resolvedId)??layouts[0]??null
  const activeZones = active?.zones??[]

  const upd = (u:Partial<DisplayLayout>) => {
    if(!active) return
    setLayouts(p=>p.map(l=>l.id===active.id?{...l,...u,updatedAt:new Date().toISOString()}:l))
  }
  const updZone = useCallback((id:string,u:Partial<Zone>)=>{
    if(!active) return
    setLayouts(p=>p.map(l=>l.id===active.id?{...l,zones:l.zones.map(z=>z.id===id?{...z,...u}:z),updatedAt:new Date().toISOString()}:l))
  },[active,setLayouts])
  const delZone = (id:string)=>{upd({zones:activeZones.filter(z=>z.id!==id)});if(selZone===id)setSelZone(null)}
  const addZone = ()=>{const z:Zone={id:`z${Date.now()}`,x:10,y:10,w:30,h:30,content:{type:'empty'},label:'โซนใหม่'};upd({zones:[...activeZones,z]});setSelZone(z.id)}
  const applyPreset=(p:LayoutPreset)=>{upd({preset:p,zones:generatePresetZones(p)});setSelZone(null)}
  const newLayout=()=>{const l:DisplayLayout={id:`layout-${Date.now()}`,name:`Layout ${layouts.length+1}`,preset:'custom',targetResolution:'1920x1080',zones:[],playerIds:[],publishMode:'both',createdBy:'u1',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),status:'draft'};setLayouts(p=>[...p,l]);setActiveId(l.id);setSelZone(null)}
  const deleteLayout=(id:string)=>{const rest=layouts.filter(l=>l.id!==id);setLayouts(rest);if(resolvedId===id)setActiveId(rest[0]?.id??'');setSelZone(null)}
  const getCanvasDims=()=>canvasRef.current?{w:canvasRef.current.offsetWidth,h:canvasRef.current.offsetHeight}:{w:800,h:450}
  const syncAndSave=async()=>{
    upd({status:'published'})
    setTimeout(async()=>{
      try{
        await fetch('/api/layouts-sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({layouts})})
        const media=JSON.parse(localStorage.getItem('ds_media')??'[]')
        const valid=media.filter((m:{url:string})=>m.url&&!m.url.startsWith('blob:'))
        if(valid.length) await fetch('/api/media/list',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({media:valid})})
      }catch{}
      toast('บันทึกและ sync สำเร็จ')
    },100)
  }
  const selZ=activeZones.find(z=>z.id===selZone)

  if(!mounted) return null
  if(layouts.length===0) return (
    <AppLayout>
      <TopBar title="Layout Designer" subtitle="ออกแบบหน้าจอแสดงผล">
        <button onClick={newLayout} className="btn btn-primary btn-sm gap-1.5"><Plus className="w-3.5 h-3.5"/>สร้าง Layout ใหม่</button>
      </TopBar>
      <div className="flex-1 flex flex-col items-center justify-center gap-5 h-[calc(100dvh-var(--topbar-h))]">
        <div className="w-20 h-20 rounded-3xl bg-primary-50 border-2 border-primary-100 flex items-center justify-center">
          <LayoutTemplate className="w-10 h-10 text-primary-400"/>
        </div>
        <div className="text-center"><p className="text-lg font-bold text-neutral-700">ยังไม่มี Layout</p><p className="text-sm text-neutral-400 mt-1">สร้าง Layout แรกเพื่อเริ่มออกแบบหน้าจอ</p></div>
        <button onClick={newLayout} className="btn btn-primary gap-2"><Plus className="w-4 h-4"/>สร้าง Layout ใหม่</button>
      </div>
    </AppLayout>
  )

  return (
    <AppLayout>
      <TopBar title="Layout Designer" subtitle="ออกแบบหน้าจอแสดงผล กำหนดโซนและเนื้อหา">
        <button onClick={()=>setShowPreview(true)} className="btn btn-secondary btn-sm gap-1.5"><Eye className="w-3.5 h-3.5"/>ดูตัวอย่าง</button>
        <button onClick={syncAndSave} className="btn btn-primary btn-sm gap-1.5" style={{background:'linear-gradient(135deg,#1e3a8a,#2563eb)'}}><Save className="w-3.5 h-3.5"/>บันทึก</button>
        <button onClick={()=>setShowPublish(true)} className="btn btn-sm gap-1.5 text-white" style={{background:'linear-gradient(135deg,#065f46,#059669)'}}><Send className="w-3.5 h-3.5"/>เผยแพร่</button>
      </TopBar>

      <div className="flex h-[calc(100dvh-var(--topbar-h))] overflow-hidden">

        {/* ── Left panel ── */}
        <div className="w-56 flex-shrink-0 border-r border-neutral-100 bg-white flex flex-col">
          <div className="px-3 py-3 border-b border-neutral-100 flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Layouts</span>
            <button onClick={newLayout} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 transition-all">
              <Plus className="w-3 h-3"/>ใหม่
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {layouts.map(l=>(
              <div key={l.id} onClick={()=>{setActiveId(l.id);setSelZone(null)}}
                className={`relative rounded-xl cursor-pointer transition-all group overflow-hidden border ${resolvedId===l.id?'border-primary-200 bg-primary-50 shadow-sm':'border-transparent hover:border-neutral-200 hover:bg-neutral-50'}`}>
                <div className="p-2">
                  <div className="relative rounded-lg overflow-hidden mb-2 bg-neutral-100" style={{paddingBottom:'56.25%'}}>
                    {l.zones.map(z=>(
                      <div key={z.id} style={{position:'absolute',left:`${z.x}%`,top:`${z.y}%`,width:`${z.w}%`,height:`${z.h}%`,background:ZONE_COLORS[z.content.type]?.bg??'#111827',border:`1px solid ${ZONE_COLORS[z.content.type]?.border??'#374151'}`}}/>
                    ))}
                    {l.zones.length===0&&<div className="absolute inset-0 flex items-center justify-center"><LayoutTemplate className="w-4 h-4 text-neutral-300"/></div>}
                  </div>
                  <p className={`text-xs font-bold truncate ${resolvedId===l.id?'text-primary-700':'text-neutral-700'}`}>{l.name}</p>
                  <div className="flex justify-between mt-1">
                    <span className="text-[10px] text-neutral-400">{l.zones.length} โซน</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${l.status==='published'?'bg-green-100 text-green-700':'bg-amber-100 text-amber-700'}`}>{l.status==='published'?'Live':'Draft'}</span>
                  </div>
                </div>
                <button onClick={e=>{e.stopPropagation();setDeleteConfirm(l.id)}} className="absolute top-2 right-2 w-6 h-6 bg-red-50 text-red-400 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-100"><Trash2 className="w-3 h-3"/></button>
              </div>
            ))}
          </div>
        </div>

        {/* ── Center canvas ── */}
        <div className="flex-1 flex flex-col overflow-hidden bg-neutral-100">
          {/* Toolbar */}
          <div className="bg-white border-b border-neutral-100 px-4 py-2 flex items-center gap-3 flex-wrap shadow-sm">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${active?.status==='published'?'bg-green-500':'bg-amber-400'}`}/>
              <span className="text-sm font-bold text-neutral-800">{active?.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{background:active?.status==='published'?'#dcfce7':'#fef3c7',color:active?.status==='published'?'#15803d':'#92400e'}}>
                {active?.status==='published'?'เผยแพร่แล้ว':'ดราฟต์'}
              </span>
            </div>
            <div className="flex-1"/>
            <div className="flex items-center gap-1 px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-neutral-200">
              <Zap className="w-3 h-3 text-neutral-400 mr-1"/>
              {PRESETS.map(p=>(
                <button key={p.id} onClick={()=>applyPreset(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${(active?.preset??'')===p.id?'bg-primary-600 text-white shadow-sm':'text-neutral-500 hover:bg-neutral-200 hover:text-neutral-700'}`}>
                  {p.label}
                </button>
              ))}
            </div>
            <button onClick={addZone} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-200 transition-all">
              <Plus className="w-3.5 h-3.5"/>เพิ่มโซน
            </button>
          </div>

          {/* Canvas area */}
          <div className="flex-1 flex items-center justify-center p-8 overflow-auto" style={{background:'linear-gradient(135deg,#e2e8f0 0%,#cbd5e1 100%)'}}>
            <div className="w-full max-w-3xl">
              <div className="flex justify-between text-xs text-neutral-500 mb-2 font-medium">
                <span>{active?.targetResolution??'1920×1080'}</span>
                <span>{activeZones.length} โซน · ลากย้าย · ลากมุมขวาล่าง resize</span>
              </div>
              <div ref={canvasRef} className="relative w-full select-none" style={{paddingBottom:'56.25%',borderRadius:'12px',overflow:'hidden',background:'#0a0f1a',boxShadow:'0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)'}} onClick={()=>setSelZone(null)}>
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{backgroundImage:'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)',backgroundSize:'10% 10%'}}/>
                {activeZones.length===0&&(
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-neutral-600">
                    <LayoutTemplate className="w-12 h-12 opacity-30"/><p className="text-sm opacity-50">เลือก Preset หรือกด "เพิ่มโซน"</p>
                  </div>
                )}
                {activeZones.map(z=>(
                  <ZoneBox key={z.id} zone={z} selected={selZone===z.id}
                    canvasW={getCanvasDims().w} canvasH={getCanvasDims().h}
                    onSelect={()=>setSelZone(z.id)} onUpdate={u=>updZone(z.id,u)}
                    onDelete={()=>delZone(z.id)} onPick={()=>setPickerZone(z.id)}/>
                ))}
              </div>
              <div className="flex gap-5 mt-3">
                {Object.entries(ZONE_COLORS).map(([k,v])=>(
                  <span key={k} className="flex items-center gap-1.5 text-[11px] text-neutral-500 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full" style={{background:v.dot}}/>{v.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="w-64 flex-shrink-0 border-l border-neutral-100 bg-white flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-primary-500"/>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{selZ?selZ.label??selZ.id:'Properties'}</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">

            {/* Layout settings */}
            <div className="space-y-3">
              <div><label className="label text-xs">ชื่อ Layout</label><input value={active?.name??''} onChange={e=>upd({name:e.target.value})} className="input text-sm"/></div>
              <div><label className="label text-xs">ความละเอียด</label>
                <select value={active?.targetResolution??'1920x1080'} onChange={e=>upd({targetResolution:e.target.value})} className="input text-sm">
                  <option value="1920x1080">1920×1080 (Full HD)</option>
                  <option value="3840x2160">3840×2160 (4K)</option>
                  <option value="1080x1920">1080×1920 (Portrait)</option>
                </select>
              </div>
            </div>

            {/* Zone settings */}
            {selZ&&(
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">โซนที่เลือก</p>
                <div><label className="label text-xs">ชื่อโซน</label><input value={selZ.label??''} onChange={e=>updZone(selZ.id,{label:e.target.value})} className="input text-sm"/></div>
                <div><label className="label text-xs">การแสดงผล</label>
                  <select value={selZ.objectFit??'cover'} onChange={e=>updZone(selZ.id,{objectFit:e.target.value as Zone['objectFit']})} className="input text-sm">
                    <option value="cover">Fill (เต็มโซน ตัดขอบ)</option>
                    <option value="contain">Fit (เห็นทั้งภาพ)</option>
                    <option value="fill">Stretch (ยืดพอดี)</option>
                    <option value="fullscreen">Full Screen (ทับทั้งจอ)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['x','y','w','h'] as const).map(k=>(
                    <div key={k}>
                      <span className="text-[10px] text-neutral-400 font-semibold uppercase">{k} %</span>
                      <input type="number" value={Math.round((selZ as unknown as Record<string,number>)[k]*10)/10} onChange={e=>updZone(selZ.id,{[k]:parseFloat(e.target.value)})} className="input text-sm py-1.5 mt-0.5" min={0} max={100} step={0.1}/>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-neutral-600">เนื้อหา</span>
                    <button onClick={()=>setPickerZone(selZ.id)} className="text-[11px] font-bold text-primary-600 hover:text-primary-700">{selZ.content.type!=='empty'?'เปลี่ยน':'+ กำหนด'}</button>
                  </div>
                  {selZ.content.type==='empty'
                    ? <button onClick={()=>setPickerZone(selZ.id)} className="w-full py-3 border-2 border-dashed border-neutral-200 rounded-xl text-xs text-neutral-400 hover:border-primary-300 hover:text-primary-500 hover:bg-primary-50 transition-all">+ เพิ่มเนื้อหา</button>
                    : <div className="flex items-center gap-2 p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                        {ZONE_ICON(selZ.content.type)}
                        <p className="text-xs font-semibold text-neutral-700 truncate">{selZ.content.cameraName??selZ.content.mediaName??selZ.content.playlistName??selZ.content.label}</p>
                      </div>
                  }
                </div>
              </div>
            )}

            {/* Zone list */}
            <div className={`${selZ?'border-t border-neutral-100 pt-3':''}`}>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">โซนทั้งหมด ({activeZones.length})</p>
              <div className="space-y-1">
                {activeZones.map(z=>(
                  <button key={z.id} onClick={()=>setSelZone(z.id)}
                    className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all ${selZone===z.id?'bg-primary-50 text-primary-700 border border-primary-200':'hover:bg-neutral-50 text-neutral-600 border border-transparent'}`}>
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{background:ZONE_COLORS[z.content.type]?.dot??'#64748b'}}/>
                    <span className="truncate flex-1">{z.label??z.id}</span>
                    <ChevronRight className="w-3 h-3 opacity-40 flex-shrink-0"/>
                  </button>
                ))}
                <button onClick={addZone} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-all font-medium">
                  <Plus className="w-3 h-3"/>เพิ่มโซน
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {Toast}

      {deleteConfirm&&(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)',backdropFilter:'blur(4px)'}} onClick={()=>setDeleteConfirm(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-bold text-center mb-1">ลบ Layout นี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{layouts.find(l=>l.id===deleteConfirm)?.name}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteConfirm(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>{deleteLayout(deleteConfirm!);setDeleteConfirm(null)}} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}
      {pickerZone&&<ContentPicker onSelect={c=>{if(active)updZone(pickerZone,{content:c});setPickerZone(null)}} onClose={()=>setPickerZone(null)}/>}
      {showPublish&&<PublishModal layout={active!} serverUrl={serverUrl} onClose={()=>setShowPublish(false)}/>}
      {showPreview&&(
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-8" onClick={()=>setShowPreview(false)}>
          <div className="w-full max-w-4xl" onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <span className="text-white font-bold">{active?.name}</span>
              <div className="flex gap-2">
                <a href={`/display?screen=layout-${active?.id}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-white/10 text-white text-xs rounded-lg hover:bg-white/20 font-semibold">เปิดเต็มจอ ↗</a>
                <button onClick={()=>setShowPreview(false)} className="px-3 py-1.5 bg-white/10 text-white text-xs rounded-lg hover:bg-white/20 font-semibold">✕ ปิด</button>
              </div>
            </div>
            <div className="relative w-full rounded-xl overflow-hidden" style={{paddingBottom:'56.25%',background:'#000'}}>
              {activeZones.map(z=>(
                <div key={z.id} style={{position:'absolute',left:`${z.x}%`,top:`${z.y}%`,width:`${z.w}%`,height:`${z.h}%`,background:ZONE_COLORS[z.content.type]?.bg,border:`1px solid ${ZONE_COLORS[z.content.type]?.border}`}}
                  className="flex flex-col items-center justify-center overflow-hidden">
                  {ZONE_ICON(z.content.type)}
                  <p className="text-[10px] mt-1 font-medium text-center px-1 truncate max-w-full" style={{color:ZONE_COLORS[z.content.type]?.text}}>
                    {z.content.cameraName??z.content.mediaName??z.content.playlistName??z.label??z.content.type}
                  </p>
                </div>
              ))}
              {activeZones.length===0&&<div className="absolute inset-0 flex items-center justify-center text-neutral-600 text-sm">ยังไม่มีโซน</div>}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}