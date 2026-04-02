'use client'
import { useState, useEffect, useRef } from 'react'
import { LANGUAGES, getLang, setLang, type Lang } from '@/lib/i18n'
import { Bell, X, AlertCircle, CheckCircle, Info } from 'lucide-react'
import Sidebar from './Sidebar'

// ── Notification types ────────────────────────────────────────────────────────
interface Notification {
  id: string
  type: 'info' | 'warning' | 'success' | 'error'
  title: string
  body: string
  time: string
  read: boolean
}

const NOTIF_ICON = {
  info:    <Info className="w-4 h-4 text-blue-500"/>,
  warning: <AlertCircle className="w-4 h-4 text-amber-500"/>,
  success: <CheckCircle className="w-4 h-4 text-green-500"/>,
  error:   <AlertCircle className="w-4 h-4 text-red-500"/>,
}

// ── LangOption type ───────────────────────────────────────────────────────────
type LangOption = { code: Lang; label: string; flag: string }

// ── NotifBell ─────────────────────────────────────────────────────────────────
function NotifBell() {
  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)
  const [notifs, setNotifs] = useState<Notification[]>([])
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    try {
      const stored = JSON.parse(localStorage.getItem('ds_notifications') ?? '[]')
      setNotifs(stored)
    } catch {}

    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const unread = notifs.filter(n => !n.read).length

  const markAllRead = () => {
    const updated = notifs.map(n => ({ ...n, read: true }))
    setNotifs(updated)
    localStorage.setItem('ds_notifications', JSON.stringify(updated))
  }

  const dismiss = (id: string) => {
    const updated = notifs.filter(n => n.id !== id)
    setNotifs(updated)
    localStorage.setItem('ds_notifications', JSON.stringify(updated))
  }

  const addSampleNotif = () => {
    const n: Notification = {
      id: `n${Date.now()}`,
      type: 'info',
      title: 'ระบบทำงานปกติ',
      body: 'เซิร์ฟเวอร์และกล้อง CCTV ทำงานปกติ',
      time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      read: false,
    }
    const updated = [n, ...notifs].slice(0, 20)
    setNotifs(updated)
    localStorage.setItem('ds_notifications', JSON.stringify(updated))
  }

  // ไม่ render อะไรก่อน mount เพื่อป้องกัน hydration mismatch
  if (!mounted) {
    return (
      <div className="w-8 h-8 flex items-center justify-center rounded-xl flex-shrink-0">
        <Bell className="w-4 h-4 text-neutral-500"/>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        onClick={() => { setOpen(v => !v); if (notifs.length === 0) addSampleNotif() }}
        className="relative w-8 h-8 flex items-center justify-center rounded-xl hover:bg-neutral-100 transition-colors">
        <Bell className="w-4 h-4 text-neutral-500"/>
        {unread > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-white text-[9px] font-bold">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-80 bg-white rounded-2xl shadow-xl border border-neutral-100 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
            <span className="text-sm font-semibold">การแจ้งเตือน</span>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button onClick={markAllRead} className="text-xs text-primary-600 hover:underline">
                  อ่านทั้งหมด
                </button>
              )}
              <button onClick={() => setOpen(false)} className="w-6 h-6 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-neutral-400">
                <X className="w-3.5 h-3.5"/>
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-neutral-50">
            {notifs.length === 0 ? (
              <div className="py-10 text-center text-neutral-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30"/>
                <p className="text-sm">ไม่มีการแจ้งเตือน</p>
              </div>
            ) : notifs.map(n => (
              <div key={n.id} className={`flex items-start gap-3 px-4 py-3 hover:bg-neutral-50 transition-colors ${!n.read ? 'bg-blue-50/40' : ''}`}>
                <div className="mt-0.5 flex-shrink-0">{NOTIF_ICON[n.type]}</div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!n.read ? 'font-semibold' : 'font-medium'} text-neutral-800`}>{n.title}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{n.body}</p>
                  <p className="text-[10px] text-neutral-300 mt-1">{n.time}</p>
                </div>
                <button onClick={() => dismiss(n.id)}
                  className="w-5 h-5 rounded flex items-center justify-center text-neutral-300 hover:text-neutral-500 hover:bg-neutral-100 flex-shrink-0">
                  <X className="w-3 h-3"/>
                </button>
              </div>
            ))}
          </div>

          <div className="px-4 py-2.5 border-t border-neutral-100 bg-neutral-50">
            <button onClick={addSampleNotif} className="text-xs text-primary-600 hover:underline w-full text-center">
              + เพิ่มการแจ้งเตือนทดสอบ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}


// ── LangSwitcher ──────────────────────────────────────────────────────────────
function LangSwitcher() {
  const [mounted, setMounted] = useState(false)
  const [lang, setLangState] = useState<Lang>('th')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    setLangState(getLang())
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const current = LANGUAGES.find((l: LangOption) => l.code === lang)

  const changeLang = (code: Lang) => {
    setOpen(false)
    setLang(code)
  }

  // Skeleton เดียวกันทั้ง server และ client ก่อน mount
  if (!mounted) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-600 flex-shrink-0">
        <span className="text-base leading-none">🇹🇭</span>
        <span className="hidden sm:block">ภาษาไทย</span>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 transition-all text-xs font-semibold text-neutral-600 select-none">
        <span className="text-base leading-none">{current?.flag}</span>
        <span className="hidden sm:block">{current?.label}</span>
        <svg className={`w-3 h-3 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-36 bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden z-50">
          {LANGUAGES.map((l: LangOption) => (
            <button key={l.code} onClick={() => changeLang(l.code)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs hover:bg-neutral-50 transition-colors ${lang === l.code ? 'bg-primary-50 text-primary-700 font-bold' : 'text-neutral-600'}`}>
              <span className="text-base">{l.flag}</span>
              <span>{l.label}</span>
              {lang === l.code && <span className="ml-auto text-primary-500 text-xs">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── TopBar ────────────────────────────────────────────────────────────────────
export function TopBar({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header style={{left:'var(--sidebar-w)',height:'var(--topbar-h)'}} className="fixed top-0 right-0 bg-white border-b border-neutral-100 z-30 px-7 flex items-center gap-4">
      <div className="flex-1 min-w-0">
        <h1 className="text-base font-semibold text-neutral-900 leading-tight truncate" suppressHydrationWarning>{title}</h1>
        {subtitle && <p className="text-xs text-neutral-400 truncate" suppressHydrationWarning>{subtitle}</p>}
      </div>
      <LangSwitcher/>
      <NotifBell/>
      {children && <div className="flex items-center gap-2 flex-shrink-0">{children}</div>}
    </header>
  )
}

// ── AppLayout ─────────────────────────────────────────────────────────────────
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex">
      <Sidebar/>
      <main style={{marginLeft:'var(--sidebar-w)',paddingTop:'var(--topbar-h)'}} className="flex-1 min-h-dvh">
        {children}
      </main>
    </div>
  )
}