'use client'
import { useState } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Users, Shield, Camera, Monitor, Bell, Settings, Save, RefreshCw, Eye, EyeOff, CheckCircle, Wifi, WifiOff, Key, Plus, Trash2, X, Edit3, Upload } from 'lucide-react'
import { useCameras, useNXConfig } from '@/lib/useStore'
import { resetAll } from '@/lib/store'
import { ROLE_LABEL, ROLE_COLOR } from '@/lib/utils'
import { useSaveToast } from '@/components/ui/SaveToast'
import type { NXCamera, User } from '@/types'

const TABS = [
  {id:'users',l:'ผู้ใช้งาน',icon:Users},
  {id:'nx',l:'NX กล้อง CCTV',icon:Camera},
  {id:'security',l:'ความปลอดภัย',icon:Shield},
  {id:'brightsign',l:'BrightSign API',icon:Monitor},
  {id:'notifications',l:'การแจ้งเตือน',icon:Bell},
  {id:'system',l:'ระบบ',icon:Settings},
]

type Role = 'admin' | 'content_manager' | 'scheduler' | 'viewer'

// ── Add/Edit User Modal ───────────────────────────────────────────────────────
function UserModal({ initial, onSave, onClose }: {
  initial?: User; onSave:(u:User)=>void; onClose:()=>void
}) {
  const [form, setForm] = useState({
    name:  initial?.name  ?? '',
    email: initial?.email ?? '',
    role:  (initial?.role ?? 'viewer') as Role,
    active: initial?.active ?? true,
  })
  const f = (k:string) => (e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) =>
    setForm(p=>({...p,[k]:e.target.value}))
  const submit = () => {
    if (!form.name || !form.email) return
    onSave({
      id: initial?.id ?? `u${Date.now()}`,
      name: form.name, email: form.email,
      role: form.role, active: form.active,
      createdAt: initial?.createdAt ?? new Date().toISOString().slice(0,10),
    })
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><Users className="w-4 h-4 text-primary-600"/>{initial?'แก้ไขผู้ใช้':'เพิ่มผู้ใช้ใหม่'}</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center"><X className="w-4 h-4 text-neutral-400"/></button>
        </div>
        <div className="space-y-3">
          <div><label className="label text-xs">ชื่อ-นามสกุล *</label>
            <input value={form.name} onChange={f('name')} className="input" placeholder="เช่น นายสมชาย ใจดี"/></div>
          <div><label className="label text-xs">อีเมล *</label>
            <input type="email" value={form.email} onChange={f('email')} className="input" placeholder="email@domain.com"/></div>
          <div><label className="label text-xs">บทบาท</label>
            <select value={form.role} onChange={f('role')} className="input">
              <option value="admin">ผู้ดูแลระบบ</option>
              <option value="content_manager">ผู้จัดการเนื้อหา</option>
              <option value="scheduler">ผู้จัดตารางเวลา</option>
              <option value="viewer">ผู้ดูอย่างเดียว</option>
            </select>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <div className={`w-9 h-5 rounded-full relative transition-colors ${form.active?'bg-primary-600':'bg-neutral-300'}`}
              onClick={()=>setForm(p=>({...p,active:!p.active}))}>
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${form.active?'left-4':'left-0.5'}`}/>
            </div>
            <span className="text-sm">{form.active?'ใช้งาน':'ปิดการใช้งาน'}</span>
          </label>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={submit} disabled={!form.name||!form.email} className="flex-1 btn btn-primary justify-center">
            {initial?'บันทึก':'เพิ่มผู้ใช้'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Add Camera Modal ──────────────────────────────────────────────────────────
function AddCameraModal({ onAdd, onClose }: { onAdd:(c:NXCamera)=>void; onClose:()=>void }) {
  const [form, setForm] = useState({ name:'', model:'', groupName:'', id:'' })
  const f = (k:string) => (e:React.ChangeEvent<HTMLInputElement>) => setForm(p=>({...p,[k]:e.target.value}))
  const submit = () => {
    if (!form.name) return
    onAdd({ id:form.id||`cam-${Date.now()}`, name:form.name, status:'Online', model:form.model||undefined, groupName:form.groupName||undefined })
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <h3 className="font-semibold mb-4 flex items-center gap-2"><Camera className="w-4 h-4 text-primary-600"/>เพิ่มกล้องใหม่</h3>
        <div className="space-y-3">
          <div><label className="label text-xs">ชื่อกล้อง *</label><input value={form.name} onChange={f('name')} className="input" placeholder="เช่น กล้องล็อบบี้ชั้น 1"/></div>
          <div><label className="label text-xs">Camera ID (จาก NX)</label><input value={form.id} onChange={f('id')} className="input" placeholder="เช่น cam-007"/></div>
          <div><label className="label text-xs">รุ่นกล้อง</label><input value={form.model} onChange={f('model')} className="input" placeholder="เช่น Axis P3245"/></div>
          <div><label className="label text-xs">กลุ่ม/โซน</label><input value={form.groupName} onChange={f('groupName')} className="input" placeholder="เช่น ชั้น 1"/></div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={submit} disabled={!form.name} className="flex-1 btn btn-primary justify-center">เพิ่มกล้อง</button>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const [tab, setTab] = useState('users')
  const [cameras, setCameras] = useCameras()
  const [nxConfig, setNxConfig] = useNXConfig()
  const { toast, Toast } = useSaveToast()

  // ── Users state ──────────────────────────────────────────────────────────
  const [users, setUsers] = useState<User[]>(() => {
    try { return JSON.parse(localStorage.getItem('ds_users') ?? '[]') } catch { return [] }
  })
  const [showAddUser, setShowAddUser] = useState(false)
  const [editUser, setEditUser] = useState<User|null>(null)
  const [deleteUserId, setDeleteUserId] = useState<string|null>(null)

  const saveUsers = (next: User[]) => {
    setUsers(next)
    localStorage.setItem('ds_users', JSON.stringify(next))
  }

  // ── NX state ─────────────────────────────────────────────────────────────
  const [nxHost, setNxHost] = useState(nxConfig.host || '192.168.50.51')
  const [nxPort, setNxPort] = useState(nxConfig.port || '7001')
  const [nxUser, setNxUser] = useState(nxConfig.username || 'admin')
  const [nxPass, setNxPass] = useState(nxConfig.password || '')
  const [showPass, setShowPass] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testOk, setTestOk] = useState<boolean|null>(null)
  const [testMsg, setTestMsg] = useState('')
  const [debugLogs, setDebugLogs] = useState<string[]>([])
  const [useHttps, setUseHttps] = useState(true)
  const [showAddCam, setShowAddCam] = useState(false)
  const [deleteCamId, setDeleteCamId] = useState<string|null>(null)

  // ── Other settings ───────────────────────────────────────────────────────
  const [systemName, setSystemName] = useState(() => { try { return localStorage.getItem('ds_system_name') ?? 'ระบบบริหารจัดการป้ายดิจิทัล' } catch { return 'ระบบบริหารจัดการป้ายดิจิทัล' } })
  const [orgName, setOrgName] = useState(() => { try { return localStorage.getItem('ds_org_name') ?? 'สำนักงาน...' } catch { return 'สำนักงาน...' } })
  const [logoUrl, setLogoUrl] = useState(() => { try { return localStorage.getItem('ds_logo_url') ?? '' } catch { return '' } })
  const [logoUploading, setLogoUploading] = useState(false)

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoUploading(true)
    const canvas = document.createElement('canvas')
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      // Resize to max 200x200 to keep localStorage small
      const max = 200
      const ratio = Math.min(max / img.width, max / img.height, 1)
      canvas.width  = Math.round(img.width  * ratio)
      canvas.height = Math.round(img.height * ratio)
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const compressed = canvas.toDataURL('image/png', 0.85)
      URL.revokeObjectURL(objectUrl)
      setLogoUrl(compressed)
      try { localStorage.setItem('ds_logo_url', compressed) } catch {
        // Still too large — store without saving
        toast('รูปใหญ่เกินไป ลองใช้รูปขนาดเล็กกว่านี้')
        setLogoUploading(false); return
      }
      setLogoUploading(false)
      toast('อัปโหลด Logo สำเร็จ')
    }
    img.src = objectUrl
  }

  const saveSystemSettings = () => {
    localStorage.setItem('ds_system_name', systemName)
    localStorage.setItem('ds_org_name', orgName)
    toast('บันทึกข้อมูลระบบสำเร็จ')
  }
  const [notifEmail, setNotifEmail] = useState('admin@agency.go.th')
  const [notifLine, setNotifLine] = useState('')
  const [notifToggles, setNotifToggles] = useState({offline:true, storage:true, camera:true, layout:true})
  const [bsPort, setBsPort] = useState('8080')
  const [bsTimeout, setBsTimeout] = useState('6000')

  const saveNXConfig = async () => {
    setNxConfig({ host:nxHost, port:nxPort, username:nxUser, password:nxPass, useHttps })
    await fetch('/api/nx/config', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host:nxHost, port:nxPort, username:nxUser, password:nxPass })
    }).catch(()=>{})
    toast('บันทึกการตั้งค่า NX สำเร็จ')
  }

  const fetchCameras = async () => {
    setTesting(true); setTestOk(null); setTestMsg(''); setDebugLogs([])
    setNxConfig({ host:nxHost, port:nxPort, username:nxUser, password:nxPass, useHttps })
    try {
      const params = new URLSearchParams({ host:nxHost, port:nxPort, username:nxUser, password:nxPass, https:useHttps?'true':'false' })
      const res = await fetch(`/api/nx/cameras?${params}`)
      const data = await res.json()
      if (data.logs) setDebugLogs(data.logs)
      if (data.cameras?.length) {
        setCameras(data.cameras)
        await fetch('/api/nx/config', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ host:nxHost, port:nxPort, username:nxUser, password:nxPass })
        }).catch(()=>{})
        setTestOk(true)
        setTestMsg(data.source?.startsWith('mock') ? `ใช้ mock data — ${data.error??''}` : `✅ โหลดกล้อง ${data.cameras.length} ตัว (${data.source})`)
        toast(`โหลดกล้องสำเร็จ ${data.cameras.length} ตัว`)
      } else { setTestOk(false); setTestMsg('ไม่พบกล้อง') }
    } catch { setTestOk(false); setTestMsg('เชื่อมต่อไม่ได้') }
    setTesting(false)
  }

  const testConnection = async () => {
    setTesting(true); setTestOk(null); setTestMsg(''); setDebugLogs([])
    try {
      const params = new URLSearchParams({ host:nxHost, port:nxPort, username:nxUser, password:nxPass, https:useHttps?'true':'false' })
      const res = await fetch(`/api/nx/cameras?${params}`)
      const data = await res.json()
      if (data.logs) setDebugLogs(data.logs)
      if (!data.source?.startsWith('mock')) { setTestOk(true); setTestMsg(`เชื่อมต่อสำเร็จ (${data.source})`) }
      else { setTestOk(false); setTestMsg(`ใช้ mock — ${data.error??'ตรวจสอบ IP/Password'}`) }
    } catch { setTestOk(false); setTestMsg('เชื่อมต่อไม่ได้') }
    setTesting(false)
  }

  return (
    <AppLayout>
      <TopBar title="ตั้งค่าระบบ" subtitle="บริหารผู้ใช้ กล้อง CCTV และการเชื่อมต่อ"/>
      <div className="p-7 flex gap-5">
        <div className="w-48 flex-shrink-0 space-y-0.5">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${tab===t.id?'bg-primary-50 text-primary-700':'text-neutral-600 hover:bg-neutral-100'}`}>
              <t.icon className="w-4 h-4"/>{t.l}
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-0 space-y-5">

          {/* Users */}
          {tab==='users' && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">ผู้ใช้งานและสิทธิ์ (RBAC)</h2>
                <button onClick={()=>setShowAddUser(true)} className="btn btn-primary btn-sm gap-1.5">
                  <Plus className="w-3.5 h-3.5"/>เพิ่มผู้ใช้
                </button>
              </div>
              <div className="card overflow-hidden">
                <table className="w-full tbl">
                  <thead><tr><th>ชื่อ</th><th>อีเมล</th><th>บทบาท</th><th>สถานะ</th><th></th></tr></thead>
                  <tbody>
                    {users.length === 0 && (
                      <tr><td colSpan={5} className="py-12 text-center text-neutral-400 text-sm">ยังไม่มีผู้ใช้ — กด "เพิ่มผู้ใช้"</td></tr>
                    )}
                    {users.map(u => (
                      <tr key={u.id}>
                        <td><div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-xs font-bold text-primary-700">{u.name[0]}</div>
                          <span className="font-medium">{u.name}</span>
                        </div></td>
                        <td className="text-neutral-500">{u.email}</td>
                        <td><span className={`badge ${ROLE_COLOR[u.role]}`}>{ROLE_LABEL[u.role]}</span></td>
                        <td><span className={`flex items-center gap-1.5 text-xs ${u.active?'text-green-600':'text-neutral-400'}`}>
                          <span className={`w-2 h-2 rounded-full ${u.active?'bg-green-500':'bg-neutral-300'}`}/>
                          {u.active?'ใช้งาน':'ปิด'}
                        </span></td>
                        <td><div className="flex gap-1 justify-end">
                          <button onClick={()=>setEditUser(u)} className="w-7 h-7 rounded hover:bg-neutral-100 flex items-center justify-center"><Edit3 className="w-3.5 h-3.5 text-neutral-400"/></button>
                          <button onClick={()=>setDeleteUserId(u.id)} className="w-7 h-7 rounded hover:bg-red-50 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5 text-red-400"/></button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* NX */}
          {tab==='nx' && (
            <>
              <h2 className="text-base font-semibold">NX Witness Server (กล้อง CCTV)</h2>
              <div className="card p-5 space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Camera className="w-4 h-4"/>การเชื่อมต่อ</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Host / IP</label><input value={nxHost} onChange={e=>setNxHost(e.target.value)} className="input"/></div>
                  <div><label className="label">Port</label><input value={nxPort} onChange={e=>setNxPort(e.target.value)} className="input"/></div>
                  <div><label className="label">Username</label><input value={nxUser} onChange={e=>setNxUser(e.target.value)} className="input"/></div>
                  <div><label className="label">Password</label>
                    <div className="relative">
                      <input type={showPass?'text':'password'} value={nxPass} onChange={e=>setNxPass(e.target.value)} className="input pr-10" placeholder="••••••••"/>
                      <button onClick={()=>setShowPass(s=>!s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">{showPass?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button>
                    </div>
                  </div>
                </div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className={`w-9 h-5 rounded-full relative transition-colors ${useHttps?'bg-primary-600':'bg-neutral-300'}`} onClick={()=>setUseHttps(v=>!v)}>
                    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${useHttps?'left-4':'left-0.5'}`}/>
                  </div>
                  <span className="text-sm">ใช้ HTTPS (NX 5.x+)</span>
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  <button onClick={testConnection} disabled={testing} className="btn btn-secondary btn-sm gap-1.5"><RefreshCw className={`w-3.5 h-3.5 ${testing?'animate-spin':''}`}/>ทดสอบการเชื่อมต่อ</button>
                  <button onClick={fetchCameras} disabled={testing} className="btn btn-secondary btn-sm gap-1.5"><Camera className="w-3.5 h-3.5"/>โหลดกล้องจาก NX</button>
                  <button onClick={saveNXConfig} className="btn btn-primary btn-sm gap-1.5"><Save className="w-3.5 h-3.5"/>บันทึกการตั้งค่า</button>
                  {testOk===true && <span className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="w-4 h-4"/>{testMsg}</span>}
                  {testOk===false && <span className="text-sm text-red-500">{testMsg}</span>}
                </div>
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs font-mono text-blue-600">
                  <p>GET  {useHttps?'https':'http'}://{nxHost}:{nxPort}/rest/v3/devices?deviceType=Camera</p>
                </div>
                {debugLogs.length > 0 && (
                  <div className="p-3 bg-neutral-900 rounded-xl max-h-48 overflow-y-auto">
                    <p className="text-xs font-semibold text-neutral-400 mb-2">Debug Log</p>
                    {debugLogs.map((log,i)=><p key={i} className={`text-xs font-mono ${log.includes('200')||log.includes('YES')?'text-green-400':log.startsWith('  ')?'text-neutral-400':'text-yellow-400'}`}>{log}</p>)}
                  </div>
                )}
              </div>
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold">กล้องทั้งหมด ({cameras.length})</h3>
                  <div className="flex gap-2">
                    <button onClick={fetchCameras} disabled={testing} className="btn btn-secondary btn-sm gap-1.5"><RefreshCw className={`w-3.5 h-3.5 ${testing?'animate-spin':''}`}/>รีเฟรช</button>
                    <button onClick={()=>setShowAddCam(true)} className="btn btn-primary btn-sm gap-1.5"><Plus className="w-3.5 h-3.5"/>เพิ่มกล้อง</button>
                  </div>
                </div>
                <div className="space-y-2">
                  {cameras.map(cam=>(
                    <div key={cam.id} className="flex items-center gap-3 p-3 bg-neutral-50 rounded-xl group">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cam.status==='Online'?'bg-green-100':'bg-neutral-200'}`}><Camera className={`w-4 h-4 ${cam.status==='Online'?'text-green-600':'text-neutral-400'}`}/></div>
                      <div className="flex-1 min-w-0"><p className="text-sm font-medium">{cam.name}</p><p className="text-xs text-neutral-400">{cam.model??'—'} · ID: {cam.id}</p></div>
                      <span className={`flex items-center gap-1 text-xs ${cam.status==='Online'?'text-green-600':'text-neutral-400'}`}>{cam.status==='Online'?<Wifi className="w-3 h-3"/>:<WifiOff className="w-3 h-3"/>}{cam.status==='Online'?'ออนไลน์':'ออฟไลน์'}</span>
                      <button onClick={()=>setDeleteCamId(cam.id)} className="w-7 h-7 rounded hover:bg-red-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5 text-red-400"/></button>
                    </div>
                  ))}
                  {cameras.length===0 && <div className="py-10 text-center text-neutral-400 text-sm">ยังไม่มีกล้อง — กด "โหลดกล้องจาก NX"</div>}
                </div>
              </div>
            </>
          )}

          {/* Security */}
          {tab==='security' && (
            <>
              <h2 className="text-base font-semibold">ความปลอดภัย</h2>
              <div className="card p-5 space-y-4">
                <div className="flex items-start justify-between p-4 bg-blue-50 border border-blue-200 rounded-xl">
                  <div><p className="text-sm font-semibold text-blue-800">ThaID / Digital ID (ETDA)</p><p className="text-xs text-blue-600 mt-0.5">รองรับการเข้าสู่ระบบผ่าน ThaID</p></div>
                  <button className="btn btn-sm bg-blue-600 text-white hover:bg-blue-700">ตั้งค่า</button>
                </div>
                <div className="space-y-3">
                  {['บังคับใช้ 2FA','Session timeout อัตโนมัติ (30 นาที)','บันทึก Audit Log ทุกการดำเนินการ'].map(l=>(
                    <label key={l} className="flex items-center gap-3 cursor-pointer">
                      <div className="w-9 h-5 rounded-full relative bg-primary-600"><div className="w-4 h-4 bg-white rounded-full absolute top-0.5 left-4"/></div>
                      <span className="text-sm">{l}</span>
                    </label>
                  ))}
                </div>
                <button onClick={()=>toast('บันทึกการตั้งค่าความปลอดภัย')} className="btn btn-primary btn-sm gap-1.5"><Save className="w-3.5 h-3.5"/>บันทึก</button>
              </div>
            </>
          )}

          {/* BrightSign API */}
          {tab==='brightsign' && (
            <>
              <h2 className="text-base font-semibold">BrightSign Local Web API</h2>
              <div className="card p-5 space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">⚠️ เปิด &quot;Device Web Server&quot; ใน BrightSign ทุกเครื่อง</div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">Default Port</label><input type="number" value={bsPort} onChange={e=>setBsPort(e.target.value)} className="input"/></div>
                  <div><label className="label">Timeout (ms)</label><input type="number" value={bsTimeout} onChange={e=>setBsTimeout(e.target.value)} className="input"/></div>
                </div>
                <div><label className="label flex items-center gap-1.5"><Key className="w-3.5 h-3.5"/>API Key</label>
                  <div className="flex gap-2"><input type="password" defaultValue="sk-dscms-prod-a7f2b8e4" className="input font-mono text-xs flex-1" readOnly/><button className="btn btn-secondary btn-sm">สร้างใหม่</button></div>
                </div>
                <button onClick={()=>toast('บันทึกการตั้งค่า BrightSign')} className="btn btn-primary btn-sm gap-1.5"><Save className="w-3.5 h-3.5"/>บันทึก</button>
              </div>
            </>
          )}

          {/* Notifications */}
          {tab==='notifications' && (
            <>
              <h2 className="text-base font-semibold">การแจ้งเตือน</h2>
              <div className="card p-5 space-y-3">
                {[
                  {k:'offline' as const, l:'เครื่องเล่นออฟไลน์'},
                  {k:'storage' as const, l:'พื้นที่จัดเก็บใกล้เต็ม'},
                  {k:'camera'  as const, l:'กล้อง CCTV ออฟไลน์'},
                  {k:'layout'  as const, l:'Layout เปลี่ยนแปลง'},
                ].map(n=>(
                  <div key={n.k} className="flex items-center justify-between p-3 bg-neutral-50 rounded-xl">
                    <p className="text-sm">{n.l}</p>
                    <div className={`w-9 h-5 rounded-full relative cursor-pointer transition-colors ${notifToggles[n.k]?'bg-primary-600':'bg-neutral-300'}`}
                      onClick={()=>setNotifToggles(p=>({...p,[n.k]:!p[n.k]}))}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${notifToggles[n.k]?'left-4':'left-0.5'}`}/>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card p-5 space-y-3">
                <div><label className="label">อีเมลรับแจ้งเตือน</label><input type="email" value={notifEmail} onChange={e=>setNotifEmail(e.target.value)} className="input"/></div>
                <div><label className="label">Line Notify Token</label><input value={notifLine} onChange={e=>setNotifLine(e.target.value)} className="input" placeholder="token (ถ้ามี)"/></div>
                <button onClick={()=>toast('บันทึกการตั้งค่าการแจ้งเตือน')} className="btn btn-primary btn-sm gap-1.5"><Save className="w-3.5 h-3.5"/>บันทึก</button>
              </div>
            </>
          )}

          {/* System */}
          {tab==='system' && (
            <>
<h2 className="text-base font-semibold">ตั้งค่าระบบ</h2>
              <div className="card p-5 space-y-3">
                {/* Logo upload */}
                <div>
                  <label className="label">Logo หน่วยงาน</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-neutral-200 flex items-center justify-center overflow-hidden bg-neutral-50 flex-shrink-0">
                      {logoUrl
                        ? <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1"/>
                        : <span className="text-2xl">🏢</span>
                      }
                    </div>
                    <div className="flex-1 space-y-2">
                      <label className="btn btn-secondary btn-sm gap-1.5 cursor-pointer inline-flex">
                        <Upload className="w-3.5 h-3.5"/>
                        {logoUploading ? 'กำลังอัปโหลด...' : 'เลือกไฟล์ Logo'}
                        <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload}/>
                      </label>
                      {logoUrl && (
                        <button onClick={()=>{setLogoUrl('');localStorage.removeItem('ds_logo_url');toast('ลบ Logo แล้ว')}}
                          className="btn btn-sm gap-1 text-red-500 hover:bg-red-50 border border-red-200 ml-2">
                          <Trash2 className="w-3 h-3"/>ลบ
                        </button>
                      )}
                      <p className="text-xs text-neutral-400">PNG, JPG, SVG · แนะนำ 200×200px ขึ้นไป</p>
                    </div>
                  </div>
                </div>
                <div><label className="label">ชื่อระบบ</label><input value={systemName} onChange={e=>setSystemName(e.target.value)} className="input"/></div>
                <div><label className="label">ชื่อหน่วยงาน</label><input value={orgName} onChange={e=>setOrgName(e.target.value)} className="input"/></div>
                <button onClick={saveSystemSettings} className="btn btn-primary btn-sm gap-1.5"><Save className="w-3.5 h-3.5"/>บันทึก</button>
              </div>
              <div className="card p-5 border border-red-100">
                <h3 className="text-sm font-semibold text-red-600 mb-2">รีเซ็ตข้อมูล</h3>
                <p className="text-xs text-neutral-400 mb-3">ล้างข้อมูลทั้งหมดและกลับไปใช้ข้อมูลเริ่มต้น</p>
                <button onClick={()=>{ if(confirm('ยืนยันการรีเซ็ตข้อมูลทั้งหมด?')) resetAll() }}
                  className="btn btn-sm bg-red-50 text-red-600 border border-red-200 hover:bg-red-100">รีเซ็ตข้อมูลทั้งหมด</button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* User modals */}
      {showAddUser && <UserModal onSave={u=>{saveUsers([...users,u]);toast('เพิ่มผู้ใช้สำเร็จ')}} onClose={()=>setShowAddUser(false)}/>}
      {editUser && <UserModal initial={editUser} onSave={u=>{saveUsers(users.map(x=>x.id===u.id?u:x));toast('แก้ไขผู้ใช้สำเร็จ')}} onClose={()=>setEditUser(null)}/>}
      {deleteUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteUserId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบผู้ใช้นี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{users.find(u=>u.id===deleteUserId)?.name}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteUserId(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>{saveUsers(users.filter(u=>u.id!==deleteUserId));setDeleteUserId(null);toast('ลบผู้ใช้แล้ว')}} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}

      {/* Camera modals */}
      {showAddCam && <AddCameraModal onAdd={c=>{setCameras(p=>[...p,c]);toast('เพิ่มกล้องสำเร็จ')}} onClose={()=>setShowAddCam(false)}/>}
      {deleteCamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteCamId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบกล้องนี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{cameras.find(c=>c.id===deleteCamId)?.name}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteCamId(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>{setCameras(p=>p.filter(c=>c.id!==deleteCamId));setDeleteCamId(null);toast('ลบกล้องแล้ว')}} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}

      {Toast}
    </AppLayout>
  )
}