'use client'
import { useState } from 'react'
import { useSaveToast } from '@/components/ui/SaveToast'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Plus, CalendarDays, Clock, Monitor, Edit2, Trash2, ChevronLeft, ChevronRight, X, LayoutDashboard } from 'lucide-react'
import { useSchedules, useLayouts } from '@/lib/useStore'
import type { Schedule, RecurrenceType } from '@/types'

const REC: Record<string,string> = { once:'ครั้งเดียว', daily:'ทุกวัน', weekly:'ทุกสัปดาห์', monthly:'ทุกเดือน' }
const REC_COLOR: Record<string,string> = { once:'bg-purple-50 text-purple-600', daily:'bg-blue-50 text-blue-600', weekly:'bg-green-50 text-green-600', monthly:'bg-orange-50 text-orange-600' }
const DAYS = ['อา','จ','อ','พ','พฤ','ศ','ส']
const MONTHS_TH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']

function ScheduleModal({ initial, layouts, onSave, onClose }: {
  initial?: Schedule
  layouts: {id:string; name:string}[]
  onSave:(s:Schedule)=>void
  onClose:()=>void
}) {
  const [form, setForm] = useState({
    name:        initial?.name ?? '',
    layoutId:    initial?.layoutId ?? (layouts[0]?.id ?? ''),
    startTime:   initial?.startTime ?? '08:00',
    endTime:     initial?.endTime ?? '17:00',
    startDate:   initial?.startDate ?? new Date().toISOString().slice(0,10),
    endDate:     initial?.endDate ?? '',
    recurrence:  (initial?.recurrence ?? 'daily') as RecurrenceType,
    daysOfWeek:  initial?.daysOfWeek ?? [1,2,3,4,5],
    priority:    initial?.priority ?? 1,
  })

  const setF = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  const toggleDay = (d: number) =>
    setForm(p => ({
      ...p,
      daysOfWeek: p.daysOfWeek.includes(d) ? p.daysOfWeek.filter(x=>x!==d) : [...p.daysOfWeek, d]
    }))

  const submit = () => {
    if (!form.name) return
    onSave({
      id: initial?.id ?? `s${Date.now()}`,
      name: form.name,
      layoutId: form.layoutId,
      playlistId: initial?.playlistId ?? '',
      playerIds: initial?.playerIds ?? [],
      startDate: form.startDate,
      endDate: form.endDate || undefined,
      startTime: form.startTime,
      endTime: form.endTime,
      recurrence: form.recurrence,
      daysOfWeek: form.recurrence === 'weekly' ? form.daysOfWeek : undefined,
      priority: Number(form.priority),
      active: initial?.active ?? true,
      createdBy: 'u1',
      createdAt: initial?.createdAt ?? new Date().toISOString().slice(0,10),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h2 className="font-semibold">{initial ? 'แก้ไขตาราง' : 'สร้างตารางใหม่'}</h2>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-neutral-400"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="label text-xs">ชื่อตาราง *</label><input value={form.name} onChange={setF('name')} className="input" placeholder="เช่น ตารางวันชาติ"/></div>

          {/* Layout selector */}
          <div>
            <label className="label text-xs">Layout ที่จะแสดง *</label>
            {layouts.length === 0
              ? <p className="text-xs text-amber-600 bg-amber-50 rounded-lg p-2">ยังไม่มี Layout — กรุณาสร้าง Layout ก่อน</p>
              : <select value={form.layoutId} onChange={setF('layoutId')} className="input">
                  {layouts.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
            }
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div><label className="label text-xs">เวลาเริ่ม</label><input type="time" value={form.startTime} onChange={setF('startTime')} className="input"/></div>
            <div><label className="label text-xs">เวลาสิ้นสุด</label><input type="time" value={form.endTime} onChange={setF('endTime')} className="input"/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label text-xs">วันที่เริ่ม</label><input type="date" value={form.startDate} onChange={setF('startDate')} className="input"/></div>
            <div><label className="label text-xs">วันที่สิ้นสุด (ไม่บังคับ)</label><input type="date" value={form.endDate} onChange={setF('endDate')} className="input"/></div>
          </div>
          <div><label className="label text-xs">ความถี่</label>
            <select value={form.recurrence} onChange={setF('recurrence')} className="input">
              <option value="daily">ทุกวัน</option>
              <option value="weekly">ทุกสัปดาห์</option>
              <option value="once">ครั้งเดียว</option>
              <option value="monthly">ทุกเดือน</option>
            </select>
          </div>
          {form.recurrence === 'weekly' && (
            <div>
              <label className="label text-xs">วันที่แสดง</label>
              <div className="flex gap-2">
                {DAYS.map((d,i) => (
                  <button key={d} type="button" onClick={() => toggleDay(i)}
                    className={`w-9 h-9 rounded-full text-xs font-bold transition-all ${form.daysOfWeek.includes(i)?'bg-primary-700 text-white':'bg-neutral-100 text-neutral-400 hover:bg-neutral-200'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div><label className="label text-xs">ลำดับความสำคัญ (1=สูงสุด)</label><input type="number" value={form.priority} onChange={setF('priority')} min={1} max={10} className="input"/></div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
            <button onClick={submit} disabled={!form.name || !form.layoutId} className="flex-1 btn btn-primary justify-center">
              {initial ? 'บันทึก' : 'สร้างตาราง'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniCalendar({ schedules }: { schedules: Schedule[] }) {
  const today = new Date()
  const [month, setMonth] = useState(today.getMonth())
  const [year, setYear]   = useState(today.getFullYear())
  const first = new Date(year, month, 1).getDay()
  const days  = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: first + days }, (_, i) => i < first ? null : i - first + 1)

  const hasEvent = (d: number) => schedules.some(s => {
    if (!s.active) return false
    const start = new Date(s.startDate)
    const cell  = new Date(year, month, d)
    if (s.recurrence === 'once')   return start.toDateString() === cell.toDateString()
    if (s.recurrence === 'daily')  return cell >= start
    if (s.recurrence === 'weekly') return cell >= start && (s.daysOfWeek?.includes(cell.getDay()) ?? false)
    return false
  })

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold">ปฏิทิน</span>
        <div className="flex items-center gap-1">
          <button onClick={() => { if(month===0){setMonth(11);setYear(y=>y-1)}else setMonth(m=>m-1) }}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-neutral-100"><ChevronLeft className="w-3.5 h-3.5"/></button>
          <span className="text-xs text-neutral-600 w-20 text-center">{MONTHS_TH[month]} {year+543}</span>
          <button onClick={() => { if(month===11){setMonth(0);setYear(y=>y+1)}else setMonth(m=>m+1) }}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-neutral-100"><ChevronRight className="w-3.5 h-3.5"/></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {DAYS.map(d => <div key={d} className="text-center text-xs font-bold text-neutral-400 pb-1">{d}</div>)}
        {cells.map((day, i) => (
          <div key={i} className={`aspect-square flex items-center justify-center rounded-lg text-xs relative
            ${!day?'':day===today.getDate()&&month===today.getMonth()&&year===today.getFullYear()?'bg-primary-700 text-white font-bold':'hover:bg-neutral-100 text-neutral-600 cursor-pointer'}`}>
            {day}
            {day && hasEvent(day) && (
              <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${day===today.getDate()&&month===today.getMonth()&&year===today.getFullYear()?'bg-white':'bg-primary-500'}`}/>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SchedulePage() {
  const [schedules, setSchedules] = useSchedules()
  const [layouts] = useLayouts()
  const { toast, Toast } = useSaveToast()
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<Schedule | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const layoutOptions = layouts.map(l => ({ id: l.id, name: l.name }))

  const toggle = (id: string) =>
    setSchedules(p => p.map(s => s.id===id ? {...s, active:!s.active} : s))

  const save = (s: Schedule) => {
    const next = schedules.some(x=>x.id===s.id) ? schedules.map(x=>x.id===s.id?s:x) : [...schedules, s]
    setSchedules(next)
    fetch('/api/schedule', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ schedules: next })
    }).catch(()=>{})
    toast(s.name ? `บันทึก "${s.name}" สำเร็จ` : 'บันทึกตารางสำเร็จ')
  }

  const del = (id: string) => {
    setSchedules(p => p.filter(s => s.id !== id))
    setDeleteId(null)
  }

  const getLayoutName = (layoutId?: string) => {
    if (!layoutId) return '—'
    return layouts.find(l => l.id === layoutId)?.name ?? layoutId
  }

  return (
    <AppLayout>
      <TopBar title="ตารางเวลาการแสดงผล" subtitle="ตารางเวลา">
        <button onClick={() => setShowCreate(true)} className="btn btn-primary btn-sm gap-1.5">
          <Plus className="w-3.5 h-3.5"/>สร้างตารางใหม่
        </button>
      </TopBar>
      <div className="p-7 flex gap-5">
        <div className="flex-1 space-y-3 min-w-0">
          {schedules.length === 0 && (
            <div className="card p-16 flex flex-col items-center gap-3 text-neutral-400">
              <CalendarDays className="w-12 h-12 opacity-30"/>
              <p className="text-sm">ยังไม่มีตารางเวลา</p>
              <button onClick={() => setShowCreate(true)} className="btn btn-secondary btn-sm gap-1.5">
                <Plus className="w-3.5 h-3.5"/>สร้างตารางแรก
              </button>
            </div>
          )}
          {schedules.map(sch => (
            <div key={sch.id} className={`card p-5 transition-all ${!sch.active?'opacity-60':''}`}>
              <div className="flex items-start gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${sch.active?'bg-primary-50':'bg-neutral-100'}`}>
                  <CalendarDays className={`w-4 h-4 ${sch.active?'text-primary-600':'text-neutral-400'}`}/>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="text-sm font-semibold">{sch.name}</h3>
                    <span className={`badge ${REC_COLOR[sch.recurrence]}`}>{REC[sch.recurrence]}</span>
                    <span className={`badge ${sch.active?'bg-green-100 text-green-700':'bg-neutral-100 text-neutral-500'}`}>{sch.active?'ใช้งาน':'ปิด'}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{sch.startTime} – {sch.endTime}</span>
                    <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3"/>{sch.startDate}{sch.endDate?` ถึง ${sch.endDate}`:''}</span>
                    <span className="flex items-center gap-1"><LayoutDashboard className="w-3 h-3"/>{getLayoutName(sch.layoutId)}</span>
                    {sch.playerIds.length > 0 && <span className="flex items-center gap-1"><Monitor className="w-3 h-3"/>{sch.playerIds.length} เครื่องเล่น</span>}
                  </div>
                  {sch.daysOfWeek && (
                    <div className="flex gap-1.5 mt-2">
                      {DAYS.map((d,i) => (
                        <span key={d} className={`w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center ${sch.daysOfWeek!.includes(i)?'bg-primary-700 text-white':'bg-neutral-100 text-neutral-400'}`}>{d}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button onClick={() => toggle(sch.id)}
                    className={`relative w-10 h-6 rounded-full transition-colors ${sch.active?'bg-primary-600':'bg-neutral-300'}`}>
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${sch.active?'left-5':'left-1'}`}/>
                  </button>
                  <button onClick={() => setEditTarget(sch)} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center transition-colors">
                    <Edit2 className="w-3.5 h-3.5 text-neutral-500"/>
                  </button>
                  <button onClick={() => setDeleteId(sch.id)} className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400"/>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="w-64 flex-shrink-0 space-y-4">
          <MiniCalendar schedules={schedules} />
        </div>
      </div>

      {showCreate && <ScheduleModal layouts={layoutOptions} onSave={save} onClose={() => setShowCreate(false)} />}
      {editTarget  && <ScheduleModal layouts={layoutOptions} initial={editTarget} onSave={save} onClose={() => setEditTarget(null)} />}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={() => setDeleteId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบตารางนี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{schedules.find(s=>s.id===deleteId)?.name}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={() => del(deleteId!)} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}
      {Toast}
    </AppLayout>
  )
}