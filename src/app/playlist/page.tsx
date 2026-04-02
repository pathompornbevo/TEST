'use client'
import { useState } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Plus, Save, Clock, ListVideo, GripVertical, Edit2, Edit3, Trash2, ChevronRight, Play, X, Check, RefreshCw, Repeat } from 'lucide-react'

import { usePlaylists, useMedia } from '@/lib/useStore'
import { useSaveToast } from '@/components/ui/SaveToast'
import { formatDuration, MEDIA_ICON, MEDIA_LABEL, formatBytes } from '@/lib/utils'
import type { Playlist, PlaylistItem, MediaFile } from '@/types'

// ── Add Item Modal: pick media from library ───────────────────────────────────
function AddItemModal({ onAdd, onClose, mediaLib }: { onAdd:(item:PlaylistItem)=>void; onClose:()=>void; mediaLib:MediaFile[] }) {
  const [sel, setSel] = useState<MediaFile|null>(null)
  const [duration, setDuration] = useState(30)
  const [transition, setTransition] = useState<'none'|'fade'|'slide'>('fade')

  const confirm = () => {
    if (!sel) return
    onAdd({
      id: `pi${Date.now()}`,
      mediaId: sel.id,
      duration,
      order: 0,
      transition,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col overflow-hidden" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="font-semibold">เพิ่มสื่อเข้า Playlist</h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-neutral-400"><X className="w-4 h-4"/></button>
        </div>

        {/* Media picker */}
        <div className="flex-1 overflow-y-auto p-4">
          <p className="text-xs font-medium text-neutral-500 mb-3">เลือกสื่อจากคลัง</p>
          <div className="space-y-2">
            {mediaLib.map(m => (
              <button key={m.id} onClick={()=>setSel(m)}
                className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${sel?.id===m.id?'border-primary-500 bg-primary-50':'border-neutral-200 hover:border-neutral-300'}`}>
                <span className="text-2xl flex-shrink-0">{(MEDIA_ICON as Record<string,string>)[m.type]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{m.name}</p>
                  <p className="text-xs text-neutral-400">{(MEDIA_LABEL as Record<string,string>)[m.type]} · {formatBytes(m.size)}{m.duration?` · ${formatDuration(m.duration)}`:''}</p>
                </div>
                {sel?.id===m.id && <Check className="w-4 h-4 text-primary-600 flex-shrink-0"/>}
              </button>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="border-t border-neutral-100 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">ระยะเวลาแสดง (วินาที)</label>
              <input type="number" value={duration} onChange={e=>setDuration(Number(e.target.value))} min={1} max={3600} className="input"/>
            </div>
            <div>
              <label className="label text-xs">Transition</label>
              <select value={transition} onChange={e=>setTransition(e.target.value as typeof transition)} className="input">
                <option value="none">ไม่มี</option>
                <option value="fade">Fade</option>
                <option value="slide">Slide</option>
              </select>
            </div>
          </div>
          <button onClick={confirm} disabled={!sel}
            className="w-full btn btn-primary justify-center gap-2">
            <Plus className="w-4 h-4"/>เพิ่ม {sel?`"${sel.name}"`:'สื่อ'} เข้า Playlist
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Create Playlist Modal ─────────────────────────────────────────────────────
function CreatePlaylistModal({ onCreate, onClose }: { onCreate:(p:Playlist)=>void; onClose:()=>void }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [loop, setLoop] = useState(true)

  const submit = () => {
    if (!name) return
    onCreate({
      id: `pl${Date.now()}`,
      name, description: desc,
      items: [], totalDuration: 0,
      createdBy: 'u1',
      createdAt: new Date().toISOString().slice(0,10),
      updatedAt: new Date().toISOString().slice(0,10),
      tags: [],
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <h3 className="font-semibold mb-4 flex items-center gap-2"><ListVideo className="w-4 h-4 text-primary-600"/>สร้าง Playlist ใหม่</h3>
        <div className="space-y-3">
          <div><label className="label text-xs">ชื่อ Playlist *</label><input value={name} onChange={e=>setName(e.target.value)} className="input" placeholder="เช่น รายการวันสำคัญ"/></div>
          <div><label className="label text-xs">คำอธิบาย</label><input value={desc} onChange={e=>setDesc(e.target.value)} className="input" placeholder="อธิบายสั้นๆ (ไม่บังคับ)"/></div>
          <label className="flex items-center gap-3 cursor-pointer p-3 bg-neutral-50 rounded-xl">
            <div className={`w-9 h-5 rounded-full relative transition-colors flex-shrink-0 ${loop?'bg-primary-600':'bg-neutral-300'}`} onClick={()=>setLoop(v=>!v)}>
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${loop?'left-4':'left-0.5'}`}/>
            </div>
            <div>
              <p className="text-sm font-medium">วนซ้ำ (Loop)</p>
              <p className="text-xs text-neutral-400">เมื่อเล่นครบแล้วจะกลับมาเริ่มต้นใหม่</p>
            </div>
          </label>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={submit} disabled={!name} className="flex-1 btn btn-primary justify-center">สร้าง Playlist</button>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function PlaylistPage() {
  const [playlists, setPlaylists] = usePlaylists()
  const [mediaLib] = useMedia()
  const { toast, Toast } = useSaveToast()
  const [selId, setSelId] = useState('')
  const resolvedSelId = selId || playlists[0]?.id || ''
  const [showAddItem, setShowAddItem] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [deleteId, setDeleteId] = useState<string|null>(null)
  const [deleteItemId, setDeleteItemId] = useState<string|null>(null)
  const [editDuration, setEditDuration] = useState<{id:string;val:number}|null>(null)
  const [renamingId, setRenamingId] = useState<string|null>(null)
  const [renameVal, setRenameVal] = useState("")

  const pl = playlists.find(p=>p.id===resolvedSelId) ?? playlists[0] ?? null

  const updatePl = (updates: Partial<Playlist>) => {
    if (!pl) return
    setPlaylists(prev=>prev.map(p=>p.id===pl.id?{...p,...updates,updatedAt:new Date().toISOString().slice(0,10)}:p))
  }

  const addItem = (item: PlaylistItem) => {
    const newItems = [...(pl?.items??[]), {...item, order:(pl?.items?.length??0)+1}]
    updatePl({ items: newItems, totalDuration: newItems.reduce((s,i)=>s+i.duration,0) })
    setShowAddItem(false)
  }

  const deleteItem = (itemId: string) => {
    const newItems = (pl?.items??[]).filter(i=>i.id!==itemId).map((i,idx)=>({...i,order:idx+1}))
    updatePl({ items: newItems, totalDuration: newItems.reduce((s,i)=>s+i.duration,0) })
    setDeleteItemId(null)
  }

  const saveDuration = () => {
    if (!editDuration) return
    const newItems = (pl?.items??[]).map(i=>i.id===editDuration.id?{...i,duration:editDuration.val}:i)
    updatePl({ items: newItems, totalDuration: newItems.reduce((s,i)=>s+i.duration,0) })
    setEditDuration(null)
  }

  // Move item up/down
  const moveItem = (idx: number, dir: -1|1) => {
    const items = [...(pl?.items??[])]
    const swap = idx + dir
    if (swap < 0 || swap >= items.length) return
    ;[items[idx], items[swap]] = [items[swap], items[idx]]
    const reordered = items.map((i,n)=>({...i,order:n+1}))
    updatePl({ items: reordered })
  }

  const startRename = (p: Playlist) => { setRenamingId(p.id); setRenameVal(p.name) }
  const confirmRename = () => {
    if (!renamingId || !renameVal.trim()) return
    setPlaylists(prev => prev.map(p => p.id===renamingId ? {...p, name:renameVal.trim()} : p))
    setRenamingId(null)
  }
  const deletePlaylist = (id: string) => {
    const rest = playlists.filter(p=>p.id!==id)
    setPlaylists(rest)
    setSelId(rest[0]?.id ?? '')
    setDeleteId(null)
  }

  return (
    <AppLayout>
      <TopBar title="รายการแสดงผล (Playlist)" subtitle="Playlist">
        <button onClick={()=>setShowCreate(true)} className="btn btn-primary btn-sm gap-1.5">
          <Plus className="w-3.5 h-3.5"/>สร้างรายการใหม่
        </button>
      </TopBar>

      <div className="p-7 flex gap-5 h-[calc(100dvh-var(--topbar-h))] overflow-hidden">

        {/* Left: playlist list */}
        <div className="w-64 flex-shrink-0 space-y-2 overflow-y-auto">
          {playlists.map(p => (
            <div key={p.id} onClick={()=>setSelId(p.id)}
              className={`card p-4 cursor-pointer transition-all group ${resolvedSelId===p.id?'ring-2 ring-primary-400 bg-primary-50':'hover:shadow-md'}`}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <ListVideo className="w-4 h-4 text-primary-600"/>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                  <button onClick={e=>{e.stopPropagation();startRename(p)}} className="w-6 h-6 rounded hover:bg-primary-50 flex items-center justify-center">
                    <Edit3 className="w-3 h-3 text-primary-400"/>
                  </button>
                  <button onClick={e=>{e.stopPropagation();setDeleteId(p.id)}} className="w-6 h-6 rounded hover:bg-red-50 flex items-center justify-center">
                    <Trash2 className="w-3.5 h-3.5 text-red-400"/>
                  </button>
                </div>
              </div>
              {renamingId===p.id
                ? <div className="flex gap-1" onClick={e=>e.stopPropagation()}>
                    <input autoFocus value={renameVal} onChange={e=>setRenameVal(e.target.value)}
                      onKeyDown={e=>{if(e.key==='Enter')confirmRename();if(e.key==='Escape')setRenamingId(null)}}
                      className="input text-sm flex-1 py-1 px-2 h-7"/>
                    <button onClick={confirmRename} className="w-7 h-7 rounded bg-primary-600 text-white flex items-center justify-center"><Check className="w-3 h-3"/></button>
                    <button onClick={()=>setRenamingId(null)} className="w-7 h-7 rounded bg-neutral-100 flex items-center justify-center"><X className="w-3 h-3"/></button>
                  </div>
                : <p className={`text-sm font-semibold truncate ${selId===p.id?'text-primary-700':'text-neutral-800'}`}>{p.name}</p>
              }
              {p.description && <p className="text-xs text-neutral-400 mt-0.5 truncate">{p.description}</p>}
              <div className="flex items-center gap-3 mt-2 text-xs text-neutral-400">
                <span className="flex items-center gap-1"><ListVideo className="w-3 h-3"/>{p.items.length} รายการ</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{formatDuration(p.totalDuration)}</span>
              </div>
            </div>
          ))}
          <button onClick={()=>setShowCreate(true)}
            className="w-full border-2 border-dashed border-neutral-200 rounded-2xl p-4 flex items-center justify-center gap-2 text-xs text-neutral-400 hover:border-primary-300 hover:text-primary-500 transition-all">
            <Plus className="w-4 h-4"/>สร้างรายการใหม่
          </button>
        </div>

        {/* Right: detail */}
        {pl ? (
          <div className="flex-1 flex flex-col gap-4 overflow-hidden min-w-0">
            {/* Header */}
            <div className="card p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <h2 className="text-base font-semibold truncate">{pl.name}</h2>
                {pl.description && <p className="text-sm text-neutral-400 truncate">{pl.description}</p>}
              </div>
              <div className="flex items-center gap-2 text-sm text-neutral-500 flex-shrink-0">
                <Repeat className="w-4 h-4 text-green-500"/>
                <Clock className="w-4 h-4"/>
                {formatDuration(pl.totalDuration)}
              </div>
              <button onClick={()=>setShowAddItem(true)} className="btn btn-secondary btn-sm gap-1.5 flex-shrink-0">
                <Plus className="w-3.5 h-3.5"/>เพิ่มสื่อ
              </button>
              <button onClick={()=>toast(`บันทึก Playlist "${pl?.name}" สำเร็จ`)} className="btn btn-primary btn-sm gap-1.5 flex-shrink-0">
                <Save className="w-3.5 h-3.5"/>บันทึก
              </button>
            </div>

            {/* Items */}
            <div className="card flex-1 overflow-hidden flex flex-col">
              <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
                <span className="text-sm font-semibold">รายการสื่อ ({pl.items.length})</span>
                <button onClick={()=>setShowAddItem(true)} className="btn btn-secondary btn-sm gap-1.5">
                  <Plus className="w-3.5 h-3.5"/>เพิ่มสื่อ
                </button>
              </div>

              {pl.items.length===0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-neutral-300 gap-3">
                  <ListVideo className="w-12 h-12"/>
                  <p className="text-sm text-neutral-400">ยังไม่มีสื่อใน Playlist</p>
                  <button onClick={()=>setShowAddItem(true)} className="btn btn-secondary btn-sm gap-1.5">
                    <Plus className="w-3.5 h-3.5"/>เพิ่มสื่อจากคลัง
                  </button>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
                  {pl.items.map((item, idx) => {
                    const media = mediaLib.find(m=>m.id===item.mediaId)
                    return (
                      <div key={item.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-neutral-50 group">
                        {/* Order + drag */}
                        <div className="flex flex-col gap-0.5 flex-shrink-0">
                          <button onClick={()=>moveItem(idx,-1)} disabled={idx===0}
                            className="w-5 h-5 rounded flex items-center justify-center text-neutral-300 hover:text-neutral-600 hover:bg-neutral-100 disabled:opacity-20 text-xs">▲</button>
                          <button onClick={()=>moveItem(idx,1)} disabled={idx===pl.items.length-1}
                            className="w-5 h-5 rounded flex items-center justify-center text-neutral-300 hover:text-neutral-600 hover:bg-neutral-100 disabled:opacity-20 text-xs">▼</button>
                        </div>

                        <span className="w-5 text-center text-xs font-bold text-neutral-300 flex-shrink-0">{idx+1}</span>

                        {/* Media icon */}
                        <div className="w-10 h-7 bg-neutral-100 rounded-lg flex items-center justify-center flex-shrink-0 text-lg">
                          {media ? MEDIA_ICON[media.type] : '📁'}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-neutral-800 truncate">
                            {media?.name ?? `สื่อ ${item.mediaId}`}
                          </p>
                          <p className="text-xs text-neutral-400">
                            {media ? MEDIA_LABEL[media.type] : '—'} · Transition: {item.transition??'none'}
                          </p>
                        </div>

                        {/* Duration (editable) */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {editDuration?.id===item.id ? (
                            <div className="flex items-center gap-1">
                              <input type="number" value={editDuration.val} onChange={e=>setEditDuration({id:item.id,val:Number(e.target.value)})}
                                className="input w-20 text-sm py-1.5 text-center" min={1}/>
                              <span className="text-xs text-neutral-400">วิ</span>
                              <button onClick={saveDuration} className="w-6 h-6 rounded bg-green-100 flex items-center justify-center"><Check className="w-3 h-3 text-green-600"/></button>
                              <button onClick={()=>setEditDuration(null)} className="w-6 h-6 rounded bg-neutral-100 flex items-center justify-center"><X className="w-3 h-3"/></button>
                            </div>
                          ) : (
                            <button onClick={()=>setEditDuration({id:item.id,val:item.duration})}
                              className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-1.5 hover:border-primary-300 transition-colors">
                              <Clock className="w-3 h-3 text-neutral-400"/>
                              <span className="text-xs font-mono text-neutral-600">{item.duration} วิ</span>
                              <Edit2 className="w-2.5 h-2.5 text-neutral-300"/>
                            </button>
                          )}
                        </div>

                        {/* Delete */}
                        <button onClick={()=>setDeleteItemId(item.id)}
                          className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all flex-shrink-0">
                          <Trash2 className="w-3.5 h-3.5 text-red-400"/>
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Footer: loop indicator + total */}
              <div className="border-t border-neutral-100 px-5 py-3 bg-neutral-50 flex items-center gap-3">
                <Repeat className="w-3.5 h-3.5 text-green-500"/>
                <span className="text-xs text-neutral-500">วนซ้ำอัตโนมัติเมื่อเล่นครบ</span>
                <div className="flex items-center gap-1 ml-auto text-xs text-neutral-400">
                  <Clock className="w-3 h-3"/>
                  <span>รวม {formatDuration(pl.totalDuration)} ต่อรอบ</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-neutral-300">
            <p>เลือก Playlist หรือสร้างใหม่</p>
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreate && <CreatePlaylistModal onCreate={p=>{setPlaylists(prev=>[...prev,p]);setSelId(p.id)}} onClose={()=>setShowCreate(false)}/>}
      {showAddItem && <AddItemModal onAdd={addItem} onClose={()=>setShowAddItem(false)} mediaLib={mediaLib}/>}

      {/* Delete playlist confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบ Playlist นี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{playlists.find(p=>p.id===deleteId)?.name}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteId(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>deletePlaylist(deleteId)} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete item confirm */}
      {deleteItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteItemId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-4">ลบสื่อออกจาก Playlist?</h3>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteItemId(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>deleteItem(deleteItemId!)} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}
      {Toast}
    </AppLayout>
  )
}