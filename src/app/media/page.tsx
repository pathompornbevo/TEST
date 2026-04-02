'use client'
import { useState, useEffect, useRef } from 'react'
import { useSaveToast } from '@/components/ui/SaveToast'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Upload, Search, Grid3X3, List, Trash2, Eye, X, Tag, Plus, Check, Edit3, Settings2 } from 'lucide-react'
import { useMedia } from '@/lib/useStore'
import { formatBytes, formatDuration, formatDateThai, MEDIA_ICON, MEDIA_LABEL } from '@/lib/utils'
import type { MediaFile, MediaType } from '@/types'

const DEFAULT_CATS = ['เฉลิมพระเกียรติ','วันสำคัญ','ภารกิจ','สาธารณภัย','อื่นๆ']

function loadCats(): string[] {
  try { return JSON.parse(localStorage.getItem('ds_cats') ?? 'null') ?? DEFAULT_CATS } catch { return DEFAULT_CATS }
}
function saveCats(cats: string[]) {
  localStorage.setItem('ds_cats', JSON.stringify(cats))
}

function ManageCatsModal({ cats, onSave, onClose }: { cats:string[]; onSave:(c:string[])=>void; onClose:()=>void }) {
  const [list, setList] = useState<string[]>([...cats])
  const [input, setInput] = useState('')
  const add = () => { const t=input.trim(); if(t&&!list.includes(t)){setList(p=>[...p,t]);setInput('')} }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <h3 className="font-semibold mb-4 flex items-center gap-2"><Settings2 className="w-4 h-4 text-primary-600"/>จัดการหมวดหมู่</h3>
        <div className="flex gap-2 mb-3">
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')add()}}
            className="input flex-1" placeholder="ชื่อหมวดหมู่ใหม่"/>
          <button onClick={add} className="btn btn-secondary btn-sm"><Plus className="w-3.5 h-3.5"/></button>
        </div>
        <div className="space-y-1.5 max-h-48 overflow-y-auto mb-4">
          {list.map((c,i)=>(
            <div key={c} className="flex items-center gap-2 p-2 bg-neutral-50 rounded-lg">
              <span className="flex-1 text-sm">{c}</span>
              <button onClick={()=>setList(l=>l.filter((_,idx)=>idx!==i))}
                className="w-6 h-6 rounded hover:bg-red-50 flex items-center justify-center"><X className="w-3 h-3 text-red-400"/></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={()=>{onSave(list);onClose()}} className="flex-1 btn btn-primary justify-center">บันทึก</button>
        </div>
      </div>
    </div>
  )
}

interface MediaTypeConfig {
  id: string
  label: string
  icon: string
  extensions: string[]
  enabled: boolean
}

const BUILTIN_TYPES: MediaTypeConfig[] = [
  {id:'video',    label:'วิดีโอ',   icon:'🎬', extensions:['mp4','mov','avi','webm'], enabled:true},
  {id:'image',    label:'รูปภาพ',  icon:'🖼️', extensions:['jpg','jpeg','png','gif','webp'], enabled:true},
  {id:'audio',    label:'เสียง',    icon:'🎵', extensions:['mp3','wav','ogg'], enabled:true},
  {id:'document', label:'เอกสาร',  icon:'📄', extensions:['pdf','doc','docx','xls','xlsx'], enabled:true},
  {id:'3d',       label:'สามมิติ', icon:'🧊', extensions:['glb','gltf'], enabled:true},
  {id:'html5',    label:'HTML5',   icon:'🌐', extensions:['html','htm'], enabled:true},
]

function loadMediaTypes(): MediaTypeConfig[] {
  try {
    const saved = localStorage.getItem('ds_media_types')
    return saved ? JSON.parse(saved) : BUILTIN_TYPES
  } catch { return BUILTIN_TYPES }
}

function saveMediaTypes(types: MediaTypeConfig[]) {
  localStorage.setItem('ds_media_types', JSON.stringify(types))
}

function getTypeFromExt(ext: string, types: MediaTypeConfig[]): string {
  const found = types.find(t => t.enabled && t.extensions.includes(ext.toLowerCase()))
  return found?.id ?? 'document'
}

function ManageTypesModal({ types, onSave, onClose }: {
  types: MediaTypeConfig[]
  onSave: (t: MediaTypeConfig[]) => void
  onClose: () => void
}) {
  const [list, setList] = useState<MediaTypeConfig[]>(JSON.parse(JSON.stringify(types)))
  const [editId, setEditId] = useState<string|null>(null)
  const [newType, setNewType] = useState({ label:'', icon:'📁', extensions:'' })
  const [showAdd, setShowAdd] = useState(false)

  const update = (id: string, key: keyof MediaTypeConfig, val: unknown) =>
    setList(l => l.map(t => t.id===id ? {...t, [key]:val} : t))

  const addType = () => {
    if (!newType.label) return
    const id = `custom_${Date.now()}`
    setList(l => [...l, {
      id, label: newType.label, icon: newType.icon,
      extensions: newType.extensions.split(',').map(e=>e.trim().replace('.','')).filter(Boolean),
      enabled: true
    }])
    setNewType({ label:'', icon:'📁', extensions:'' })
    setShowAdd(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="font-semibold flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-primary-600"/>จัดการประเภทสื่อ
          </h3>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center"><X className="w-4 h-4 text-neutral-400"/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {list.map(t => (
            <div key={t.id} className="border border-neutral-200 rounded-xl overflow-hidden">
              {editId === t.id ? (
                <div className="p-3 space-y-2 bg-neutral-50">
                  <div className="flex gap-2">
                    <input value={t.icon} onChange={e=>update(t.id,'icon',e.target.value)}
                      className="input w-16 text-center text-lg" placeholder="🎬"/>
                    <input value={t.label} onChange={e=>update(t.id,'label',e.target.value)}
                      className="input flex-1" placeholder="ชื่อประเภท"/>
                  </div>
                  <div>
                    <label className="label text-xs">นามสกุลไฟล์ (คั่นด้วยจุลภาค)</label>
                    <input
                      value={t.extensions.join(',')}
                      onChange={e=>update(t.id,'extensions',e.target.value.split(',').map(x=>x.trim().replace('.','')))}
                      className="input text-sm font-mono" placeholder="mp4,mov,avi"/>
                  </div>
                  <button onClick={()=>setEditId(null)} className="btn btn-primary btn-sm gap-1.5 w-full justify-center">
                    <Check className="w-3.5 h-3.5"/>บันทึก
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3">
                  <span className="text-2xl w-8 text-center">{t.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{t.label}</p>
                    <p className="text-xs text-neutral-400 font-mono">.{t.extensions.join(', .')}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-8 h-5 rounded-full relative cursor-pointer transition-colors ${t.enabled?'bg-primary-600':'bg-neutral-300'}`}
                      onClick={()=>update(t.id,'enabled',!t.enabled)}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${t.enabled?'left-3.5':'left-0.5'}`}/>
                    </div>
                    <button onClick={()=>setEditId(t.id)}
                      className="w-7 h-7 rounded hover:bg-neutral-100 flex items-center justify-center">
                      <Edit3 className="w-3.5 h-3.5 text-neutral-400"/>
                    </button>
                    <button onClick={()=>setList(l=>l.filter(x=>x.id!==t.id))}
                      className="w-7 h-7 rounded hover:bg-red-50 flex items-center justify-center">
                      <Trash2 className="w-3.5 h-3.5 text-red-400"/>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {showAdd ? (
            <div className="border-2 border-primary-200 rounded-xl p-3 bg-primary-50 space-y-2">
              <div className="flex gap-2">
                <input value={newType.icon} onChange={e=>setNewType(p=>({...p,icon:e.target.value}))}
                  className="input w-16 text-center text-lg" placeholder="📁"/>
                <input value={newType.label} onChange={e=>setNewType(p=>({...p,label:e.target.value}))}
                  className="input flex-1" placeholder="ชื่อประเภทใหม่"/>
              </div>
              <input value={newType.extensions} onChange={e=>setNewType(p=>({...p,extensions:e.target.value}))}
                className="input text-sm font-mono" placeholder="นามสกุลไฟล์ เช่น mp4,mov"/>
              <div className="flex gap-2">
                <button onClick={()=>setShowAdd(false)} className="flex-1 btn btn-secondary btn-sm justify-center">ยกเลิก</button>
                <button onClick={addType} disabled={!newType.label} className="flex-1 btn btn-primary btn-sm justify-center gap-1.5">
                  <Plus className="w-3.5 h-3.5"/>เพิ่ม
                </button>
              </div>
            </div>
          ) : (
            <button onClick={()=>setShowAdd(true)}
              className="w-full border-2 border-dashed border-neutral-200 rounded-xl p-3 flex items-center justify-center gap-2 text-sm text-neutral-400 hover:border-primary-300 hover:text-primary-500 transition-all">
              <Plus className="w-4 h-4"/>เพิ่มประเภทใหม่
            </button>
          )}
        </div>
        <div className="px-5 py-4 border-t border-neutral-100 flex gap-3">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={()=>{onSave(list);onClose()}} className="flex-1 btn btn-primary justify-center gap-1.5">
            <Check className="w-4 h-4"/>บันทึกทั้งหมด
          </button>
        </div>
      </div>
    </div>
  )
}

function UploadModal({ onAdd, onClose, cats, mediaTypes }: { onAdd:(m:MediaFile)=>void; onClose:()=>void; cats:string[]; mediaTypes:MediaTypeConfig[] }) {
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [category, setCategory] = useState('อื่นๆ')
  const [tags, setTags] = useState('')
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  const addFiles = (fl:FileList|null) => { if(fl) setFiles(p=>[...p,...Array.from(fl)]) }

  const toBase64 = (file: File): Promise<string> =>
    new Promise(resolve => {
      const r = new FileReader()
      r.onload = () => resolve(r.result as string)
      r.readAsDataURL(file)
    })

  const uploadToServer = async (file: File): Promise<string | null> => {
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/media', { method: 'POST', body: fd })
      if (res.ok) {
        const data = await res.json()
        return data.url
      }
    } catch {}
    return null
  }

  const upload = async () => {
    if(!files.length) return
    setUploading(true)
    for (const f of files) {
      const e2 = f.name.split('.').pop()?.toLowerCase()??''
      const t = getTypeFromExt(e2, mediaTypes) as MediaType
      let url: string
      const serverUrl = await uploadToServer(f)
      if (serverUrl) {
        url = serverUrl
      } else if (t === 'image' && f.size < 2 * 1024 * 1024) {
        url = await toBase64(f)
      } else {
        url = URL.createObjectURL(f)
      }
      onAdd({
        id:`m${Date.now()}${Math.random().toString(36).slice(2,5)}`,
        name:f.name, type:t, url,
        size:f.size, tags:tags.split(',').map(t=>t.trim()).filter(Boolean),
        category, version:1, uploadedBy:'u1',
        uploadedAt:new Date().toISOString().slice(0,10),
        updatedAt:new Date().toISOString().slice(0,10),
      })
    }
    setUploading(false); setDone(true)
    try {
      const allMedia = JSON.parse(localStorage.getItem('ds_media') ?? '[]')
      const valid = allMedia.filter((m:{url:string}) => m.url && !m.url.startsWith('blob:'))
      await fetch('/api/media/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media: valid })
      })
    } catch {}
    setTimeout(()=>{ onClose() }, 700)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="font-semibold">อัปโหลดสื่อ</h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-neutral-400"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)}
            onDrop={e=>{e.preventDefault();setDragging(false);addFiles(e.dataTransfer.files)}}
            onClick={()=>ref.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-all ${dragging?'border-primary-400 bg-primary-50':'border-neutral-200 hover:border-primary-300'}`}>
            <Upload className={`w-10 h-10 ${dragging?'text-primary-500':'text-neutral-300'}`}/>
            <p className="text-sm font-medium text-neutral-600">ลากไฟล์หรือคลิกเพื่อเลือก</p>
            <p className="text-xs text-neutral-400">MP4, JPG, PNG, PDF, GLB, HTML5</p>
            <input ref={ref} type="file" multiple className="hidden" onChange={e=>addFiles(e.target.files)}/>
          </div>
          {files.length>0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {files.map((f,i)=>(
                <div key={i} className="flex items-center gap-3 p-2.5 bg-neutral-50 rounded-xl">
                  <span className="text-lg">{(MEDIA_ICON as Record<string,string>)[getTypeFromExt(f.name.split('.').pop()?.toLowerCase()??'', mediaTypes)]}</span>
                  <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{f.name}</p><p className="text-xs text-neutral-400">{formatBytes(f.size)}</p></div>
                  <button onClick={()=>setFiles(p=>p.filter((_,idx)=>idx!==i))} className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-50"><X className="w-3 h-3 text-neutral-400 hover:text-red-500"/></button>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label text-xs">หมวดหมู่</label>
              <select value={category} onChange={e=>setCategory(e.target.value)} className="input text-sm">
                {cats.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label text-xs">Tags (คั่น , )</label>
              <input value={tags} onChange={e=>setTags(e.target.value)} className="input text-sm" placeholder="เช่น ประชาสัมพันธ์"/>
            </div>
          </div>
          {done
            ? <div className="flex items-center justify-center gap-2 py-3 bg-green-50 rounded-xl text-green-600 font-medium"><Check className="w-5 h-5"/>อัปโหลดสำเร็จ!</div>
            : <button onClick={upload} disabled={!files.length||uploading} className="w-full btn btn-primary justify-center gap-2">
                {uploading?<><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>กำลังอัปโหลด...</>:<><Upload className="w-4 h-4"/>อัปโหลด {files.length} ไฟล์</>}
              </button>
          }
        </div>
      </div>
    </div>
  )
}

function TagModal({ media, onSave, onClose }: { media:MediaFile; onSave:(tags:string[])=>void; onClose:()=>void }) {
  const [list, setList] = useState<string[]>(media.tags)
  const [input, setInput] = useState('')
  const add = () => { const t=input.trim(); if(t&&!list.includes(t)){setList(p=>[...p,t]);setInput('')} }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <h3 className="font-semibold mb-1 flex items-center gap-2"><Tag className="w-4 h-4 text-primary-600"/>แก้ไข Tags</h3>
        <p className="text-xs text-neutral-400 mb-3 truncate">{media.name}</p>
        <div className="flex gap-2 mb-3">
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')add()}} className="input flex-1" placeholder="พิมพ์แล้วกด Enter"/>
          <button onClick={add} className="btn btn-secondary btn-sm"><Plus className="w-3.5 h-3.5"/></button>
        </div>
        <div className="flex flex-wrap gap-2 mb-4 min-h-[40px] p-2 bg-neutral-50 rounded-xl">
          {list.map(t=>(
            <span key={t} className="flex items-center gap-1 bg-primary-50 text-primary-700 text-xs font-medium px-2.5 py-1 rounded-full">
              {t}<button onClick={()=>setList(l=>l.filter(x=>x!==t))} className="hover:text-red-500"><X className="w-3 h-3"/></button>
            </span>
          ))}
          {list.length===0 && <p className="text-xs text-neutral-300 w-full text-center py-1">ยังไม่มี tag</p>}
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={()=>{onSave(list);onClose()}} className="flex-1 btn btn-primary justify-center">บันทึก</button>
        </div>
      </div>
    </div>
  )
}

function EditModal({ media, onSave, onClose, cats }: { media:MediaFile; onSave:(m:Partial<MediaFile>)=>void; onClose:()=>void; cats:string[] }) {
  const [name, setName] = useState(media.name)
  const [category, setCategory] = useState(media.category ?? 'อื่นๆ')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <h3 className="font-semibold mb-4 flex items-center gap-2"><Edit3 className="w-4 h-4 text-primary-600"/>แก้ไขข้อมูลสื่อ</h3>
        <div className="space-y-3">
          <div><label className="label text-xs">ชื่อไฟล์</label>
            <input value={name} onChange={e=>setName(e.target.value)} className="input" placeholder="ชื่อไฟล์"/>
          </div>
          <div><label className="label text-xs">หมวดหมู่</label>
            <select value={category} onChange={e=>setCategory(e.target.value)} className="input">
              {cats.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={()=>{onSave({name,category});onClose()}} className="flex-1 btn btn-primary justify-center">บันทึก</button>
        </div>
      </div>
    </div>
  )
}

export default function MediaPage() {
  const { toast, Toast } = useSaveToast()
  const [mediaList, setMediaList] = useMedia()
  const [view, setView]  = useState<'grid'|'list'>('grid')
  const [type, setType]  = useState<string>('all')
  const [cat, setCat]    = useState('ทั้งหมด')
  const [q, setQ]        = useState('')
  const [selected, setSel]    = useState<string[]>([])
  const [showUpload, setShowUpload] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<MediaFile|null>(null)
  const [tagTarget, setTagTarget]   = useState<MediaFile|null>(null)
  const [editTarget, setEditTarget]   = useState<MediaFile|null>(null)
  const [preview, setPreview]       = useState<MediaFile|null>(null)
  const [mounted, setMounted] = useState(false)
  const [mediaTypes, setMediaTypes] = useState<MediaTypeConfig[]>(BUILTIN_TYPES)
  const [showManageTypes, setShowManageTypes] = useState(false)
  const [cats, setCats] = useState<string[]>(DEFAULT_CATS)
  const [showManageCats, setShowManageCats] = useState(false)

  useEffect(() => {
    setCats(loadCats())
    setMediaTypes(loadMediaTypes())
    setMounted(true)
  }, [])

  // ป้องกัน hydration: ไม่ render content จาก localStorage ก่อน mount
  const CATS = ['ทั้งหมด', ...(mounted ? cats : DEFAULT_CATS)]
  const TYPES = [
    {v:'all' as const, l:'ทั้งหมด'},
    ...BUILTIN_TYPES.filter(t=>t.enabled).map(t=>({v:t.id as never, l:`${t.icon} ${t.label}`}))
  ]

  const filtered = !mounted ? [] : mediaList.filter(m => {
    const mt = type==='all'||m.type===type
    const mc = cat==='ทั้งหมด'||m.category===cat
    const mq = !q||m.name.toLowerCase().includes(q.toLowerCase())||m.tags.some(t=>t.includes(q))
    return mt&&mc&&mq
  })

  const toggle = (id:string) => setSel(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id])
  const deleteOne = (id:string) => { setMediaList(p=>p.filter(m=>m.id!==id)); setSel(s=>s.filter(x=>x!==id)); setDeleteTarget(null) }
  const deleteSelected = () => { setMediaList(p=>p.filter(m=>!selected.includes(m.id))); setSel([]) }

  return (
    <AppLayout>
      <TopBar title="คลังสื่อ" subtitle="คลังสื่อ">
        <button onClick={()=>setShowManageTypes(true)} className="btn btn-secondary btn-sm gap-1.5"><Settings2 className="w-3.5 h-3.5"/>ประเภทสื่อ</button>
        <button onClick={()=>setShowManageCats(true)} className="btn btn-secondary btn-sm gap-1.5"><Settings2 className="w-3.5 h-3.5"/>หมวดหมู่</button>
        <button onClick={()=>setShowUpload(true)} className="btn btn-primary btn-sm gap-1.5"><Upload className="w-3.5 h-3.5"/>อัปโหลดสื่อ</button>
      </TopBar>
      <div className="p-7 space-y-4">

        {/* Filter bar */}
        <div className="card p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="ค้นหาชื่อหรือ tag..." className="input pl-9"/>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {TYPES.map(t=>(
              <button key={t.v} onClick={()=>setType(t.v)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${type===t.v?'bg-primary-700 text-white':'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}>{t.l}</button>
            ))}
          </div>
          <div className="flex border border-neutral-200 rounded-lg overflow-hidden">
            <button onClick={()=>setView('grid')} className={`p-1.5 transition-colors ${view==='grid'?'bg-primary-50 text-primary-600':'text-neutral-400 hover:text-neutral-600'}`}><Grid3X3 className="w-4 h-4"/></button>
            <button onClick={()=>setView('list')} className={`p-1.5 transition-colors ${view==='list'?'bg-primary-50 text-primary-600':'text-neutral-400 hover:text-neutral-600'}`}><List className="w-4 h-4"/></button>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATS.map(c=>(
            <button key={c} onClick={()=>setCat(c)} className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-xl transition-all flex-shrink-0 ${cat===c?'bg-primary-700 text-white':'bg-white border border-neutral-200 text-neutral-600 hover:border-neutral-300'}`}>{c}</button>
          ))}
        </div>

        {/* Bulk bar */}
        {selected.length>0 && (
          <div className="flex items-center gap-3 p-3 bg-primary-50 border border-primary-200 rounded-xl">
            <span className="text-sm text-primary-700 font-medium">เลือก {selected.length} ไฟล์</span>
            <button onClick={deleteSelected} className="btn btn-sm gap-1.5" style={{background:'#fef2f2',color:'#dc2626',border:'1px solid #fca5a5'}}>
              <Trash2 className="w-3.5 h-3.5"/>ลบที่เลือก
            </button>
            <button onClick={()=>setSel([])} className="ml-auto text-xs text-neutral-400 hover:text-neutral-600">ยกเลิก</button>
          </div>
        )}

        <p className="text-sm text-neutral-400">พบ {mounted ? filtered.length : 0} รายการ</p>

        {/* Grid view */}
        {view==='grid' && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <button onClick={()=>setShowUpload(true)} className="border-2 border-dashed border-neutral-200 rounded-2xl aspect-video flex flex-col items-center justify-center gap-2 hover:border-primary-300 hover:bg-neutral-50 transition-all group">
              <Upload className="w-7 h-7 text-neutral-300 group-hover:text-primary-400"/>
              <span className="text-xs text-neutral-400 group-hover:text-primary-500 font-medium">อัปโหลด</span>
            </button>
            {filtered.map(m=>(
              <div key={m.id} className={`card overflow-hidden group cursor-pointer transition-all hover:shadow-md ${selected.includes(m.id)?'ring-2 ring-primary-500':''}`} onClick={()=>toggle(m.id)}>
                <div className="aspect-video bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center relative">
                  {m.url?.startsWith('blob:')
                    ? <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-amber-50">
                        <span className="text-2xl">⚠️</span>
                        <span className="text-[9px] text-amber-600 text-center px-1">URL หมดอายุ<br/>อัปโหลดใหม่</span>
                      </div>
                    : m.type==='image' && m.url
                    ? <img src={m.url} alt={m.name} className="w-full h-full object-cover" onError={e=>(e.currentTarget.style.display='none')}/>
                    : m.type==='video' && m.url
                    ? <video src={m.url} className="w-full h-full object-cover" muted preload="metadata" onError={e=>(e.currentTarget.style.display='none')}/>
                    : <span className="text-4xl opacity-40">{MEDIA_ICON[m.type]}</span>
                  }
                  {m.duration && <span className="absolute bottom-1.5 right-1.5 text-white text-xs px-1.5 py-0.5 rounded font-mono" style={{background:'rgba(0,0,0,0.6)'}}>{Math.floor(m.duration/60)}:{String(m.duration%60).padStart(2,'0')}</span>}
                  <div className={`absolute top-2 left-2 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selected.includes(m.id)?'bg-primary-600 border-primary-600':'border-white opacity-0 group-hover:opacity-100'}`}>
                    {selected.includes(m.id) && <Check className="w-3 h-3 text-white"/>}
                  </div>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2" style={{background:'rgba(0,0,0,0.4)'}} onClick={e=>e.stopPropagation()}>
                    <button onClick={()=>setPreview(m)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-primary-50"><Eye className="w-4 h-4 text-neutral-700"/></button>
                    <button onClick={()=>setTagTarget(m)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-primary-50"><Tag className="w-4 h-4 text-neutral-700"/></button>
                    <button onClick={()=>setEditTarget(m)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-primary-50"><Edit3 className="w-4 h-4 text-neutral-700"/></button>
                    <button onClick={()=>setDeleteTarget(m)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500"/></button>
                  </div>
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium text-neutral-800 truncate">{m.name}</p>
                  <div className="flex justify-between mt-1">
                    <span className="badge bg-neutral-100 text-neutral-500">{MEDIA_LABEL[m.type]}</span>
                    <span className="text-xs text-neutral-400">{formatBytes(m.size)}</span>
                  </div>
                  {m.tags.length>0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {m.tags.slice(0,2).map(t=><span key={t} className="text-xs bg-primary-50 text-primary-600 px-1.5 py-0.5 rounded-full">{t}</span>)}
                      {m.tags.length>2 && <span className="text-xs text-neutral-400">+{m.tags.length-2}</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List view */}
        {view==='list' && (
          <div className="card overflow-hidden">
            <table className="w-full tbl">
              <thead><tr>
                <th className="w-8"><input type="checkbox" checked={selected.length===filtered.length&&filtered.length>0} onChange={()=>setSel(selected.length===filtered.length?[]:filtered.map(m=>m.id))} className="rounded"/></th>
                <th>ชื่อไฟล์</th><th>ประเภท</th><th>หมวดหมู่</th><th>ขนาด</th><th>ระยะเวลา</th><th>อัปโหลด</th><th>Tags</th><th></th>
              </tr></thead>
              <tbody>
                {filtered.map(m=>(
                  <tr key={m.id}>
                    <td><input type="checkbox" checked={selected.includes(m.id)} onChange={()=>toggle(m.id)} className="rounded"/></td>
                    <td><div className="flex items-center gap-2.5">
                      <div className="w-10 h-7 rounded overflow-hidden bg-neutral-100 flex-shrink-0 flex items-center justify-center">
                        {(m.type==='image'||m.type==='video') && m.url?.startsWith('data:')
                          ? m.type==='image'
                            ? <img src={m.url} alt="" className="w-full h-full object-cover"/>
                            : <video src={m.url} className="w-full h-full object-cover" muted/>
                          : <span className="text-base">{MEDIA_ICON[m.type]}</span>
                        }
                      </div>
                      <div><p className="font-medium text-sm">{m.name}</p><p className="text-xs text-neutral-400">v{m.version}</p></div>
                    </div></td>
                    <td><span className="badge bg-neutral-100 text-neutral-600">{MEDIA_LABEL[m.type]}</span></td>
                    <td className="text-neutral-500">{m.category??'—'}</td>
                    <td className="font-mono text-xs text-neutral-500">{formatBytes(m.size)}</td>
                    <td className="text-neutral-500">{m.duration?formatDuration(m.duration):'—'}</td>
                    <td className="text-xs text-neutral-400">{formatDateThai(m.uploadedAt)}</td>
                    <td><div className="flex gap-1">{m.tags.slice(0,2).map(t=><span key={t} className="badge bg-primary-50 text-primary-600">{t}</span>)}</div></td>
                    <td><div className="flex gap-1">
                      <button onClick={()=>setTagTarget(m)} className="w-7 h-7 rounded hover:bg-neutral-100 flex items-center justify-center"><Tag className="w-3.5 h-3.5 text-neutral-400"/></button>
                      <button onClick={()=>setDeleteTarget(m)} className="w-7 h-7 rounded hover:bg-red-50 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5 text-red-400"/></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length===0 && <div className="py-12 text-center text-neutral-400 text-sm">ไม่พบสื่อ</div>}
          </div>
        )}
      </div>

      {showUpload && <UploadModal onAdd={m=>setMediaList(p=>[m,...p])} onClose={()=>setShowUpload(false)} cats={cats} mediaTypes={mediaTypes}/>}
      {showManageCats && <ManageCatsModal cats={cats} onSave={c=>{setCats(c);saveCats(c)}} onClose={()=>setShowManageCats(false)}/>}
      {showManageTypes && <ManageTypesModal types={mediaTypes} onSave={t=>{setMediaTypes(t);saveMediaTypes(t)}} onClose={()=>setShowManageTypes(false)}/>}
      {tagTarget && <TagModal media={tagTarget} onSave={tags=>setMediaList(p=>p.map(m=>m.id===tagTarget.id?{...m,tags}:m))} onClose={()=>setTagTarget(null)}/>}
      {editTarget && <EditModal media={editTarget} onSave={upd=>setMediaList(p=>p.map(m=>m.id===editTarget.id?{...m,...upd}:m))} onClose={()=>setEditTarget(null)} cats={cats}/>}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteTarget(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบไฟล์นี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5 break-all">{deleteTarget.name}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteTarget(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>deleteOne(deleteTarget.id)} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8" style={{background:'rgba(0,0,0,0.8)'}} onClick={()=>setPreview(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-100">
              <p className="text-sm font-medium truncate">{preview.name}</p>
              <button onClick={()=>setPreview(null)} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center"><X className="w-4 h-4 text-neutral-400"/></button>
            </div>
            <div className="aspect-video bg-neutral-900 flex items-center justify-center">
              {preview.type==='video'
                ? <video src={preview.url} controls className="w-full h-full"/>
                : preview.type==='image'
                ? <img src={preview.url} alt={preview.name} className="max-w-full max-h-full object-contain"/>
                : <span className="text-6xl opacity-30">{MEDIA_ICON[preview.type]}</span>
              }
            </div>
            <div className="px-5 py-3 bg-neutral-50 flex gap-4 text-xs text-neutral-500">
              <span>{MEDIA_LABEL[preview.type]}</span>
              <span>{formatBytes(preview.size)}</span>
              {preview.duration && <span>{formatDuration(preview.duration)}</span>}
              <span className="ml-auto">{preview.category}</span>
            </div>
          </div>
        </div>
      )}
      {Toast}
    </AppLayout>
  )
}