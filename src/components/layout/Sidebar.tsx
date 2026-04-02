'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { LayoutDashboard, FolderOpen, ListVideo, CalendarDays, LayoutTemplate, Tv2, Camera, BarChart3, Settings, LogOut, Shield, Monitor } from 'lucide-react'
import { getLang, t, type Lang } from '@/lib/i18n'

export default function Sidebar() {
  const p      = usePathname()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [lang, setLangState] = useState<Lang>('th')
  const [userName, setUserName] = useState('')
  const [userRole, setUserRole] = useState('—')
  const [logoUrl, setLogoUrl]   = useState('')
  const [orgName, setOrgName]   = useState('Digital Signage CMS')

  useEffect(() => {
    setMounted(true)
    setLangState(getLang())
    try {
      const u = JSON.parse(localStorage.getItem('ds_auth_user') ?? '{}')
      if (u.name) setUserName(u.name)
      if (u.role) setUserRole({
        admin:'ผู้ดูแลระบบ', content_manager:'Content Manager',
        scheduler:'Scheduler', viewer:'Viewer'
      }[u.role as string] ?? u.role)
      const logo = localStorage.getItem('ds_logo_url'); if(logo) setLogoUrl(logo)
      const org  = localStorage.getItem('ds_org_name'); if(org && org!=='สำนักงาน...') setOrgName(org)
    } catch {}
  }, [])

  const tr = (key: string) => t(lang, key)

  const NAV = [
    { href:'/dashboard',      icon:LayoutDashboard, label: tr('nav_dashboard') },
    { href:'/media',          icon:FolderOpen,      label: tr('nav_media') },
    { href:'/playlist',       icon:ListVideo,       label: tr('nav_playlist') },
    { href:'/schedule',       icon:CalendarDays,    label: tr('nav_schedule') },
    { href:'/layout-designer',icon:LayoutTemplate,  label: tr('nav_layout') },
    { href:'/screens',        icon:Tv2,             label: tr('nav_screens') },
    { href:'/cameras',        icon:Camera,          label: tr('nav_cameras') },
    { href:'/reports',        icon:BarChart3,       label: tr('nav_reports') },
    { href:'/settings',       icon:Settings,        label: tr('nav_settings') },
  ]

  const logout = async () => {
    await fetch('/api/auth', { method: 'DELETE' })
    localStorage.removeItem('ds_auth_user')
    router.replace('/login')
  }

  return (
    <aside style={{width:'var(--sidebar-w)'}} className="fixed left-0 top-0 h-full bg-white border-r border-neutral-100 flex flex-col z-40">

      {/* Logo */}
      <div className="px-5 py-4 border-b border-neutral-100">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0"
            style={{background: (mounted && logoUrl) ? 'white' : '#1d4ed8', border: (mounted && logoUrl) ? '1px solid #e2e8f0' : 'none'}}
          >
            {mounted && logoUrl
              ? <img src={logoUrl} alt="Logo" className="w-full h-full object-contain"/>
              : <div className="w-full h-full flex items-center justify-center"><Monitor className="w-4 h-4 text-white"/></div>
            }
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-primary-700 leading-tight truncate">
              {mounted ? orgName : 'Digital Signage CMS'}
            </p>
            <p className="text-[10px] text-neutral-400">v2.0 · BrightSign</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">{tr('nav_menu')}</p>
        {NAV.slice(0,7).map(({href,icon:Icon,label}) => (
          <Link key={href} href={href} className={`nav-link ${p.startsWith(href)?'active':''}`}>
            <Icon className="w-4 h-4 flex-shrink-0"/>
            <span className="truncate">{label}</span>
            {p.startsWith(href) && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0"/>}
          </Link>
        ))}
        <div className="pt-3">
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-neutral-400">{tr('nav_system')}</p>
          {NAV.slice(7).map(({href,icon:Icon,label}) => (
            <Link key={href} href={href} className={`nav-link ${p.startsWith(href)?'active':''}`}>
              <Icon className="w-4 h-4 flex-shrink-0"/>
              <span className="truncate">{label}</span>
              {p.startsWith(href) && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0"/>}
            </Link>
          ))}
        </div>
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-neutral-100">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-neutral-50 cursor-pointer">
          <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
            <Shield className="w-3.5 h-3.5 text-primary-600"/>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-neutral-800 truncate">
              {mounted ? (userName || 'ผู้ใช้งาน') : 'ผู้ใช้งาน'}
            </p>
            <p className="text-[10px] text-neutral-400">{mounted ? userRole : '—'}</p>
          </div>
        </div>
        <button onClick={logout} className="nav-link w-full mt-0.5 text-red-500 hover:bg-red-50 hover:text-red-600">
          <LogOut className="w-4 h-4"/><span>{tr('nav_logout')}</span>
        </button>
      </div>
    </aside>
  )
}