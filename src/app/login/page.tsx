'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { user:'admin', pass:'admin', role:'System Administrator', initial:'A', color:'#4f8ef7' },
  { user:'pimjai@agency.go.th', pass:'content1234', role:'Content Manager', initial:'P', color:'#34d399' },
  { user:'wichai@agency.go.th', pass:'sched1234', role:'Scheduler', initial:'W', color:'#a78bfa' },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail]         = useState('')
  const [pass, setPass]           = useState('')
  const [showPass, setShowPass]   = useState(false)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [thaiIDMsg, setThaiIDMsg] = useState(false)
  const [mounted, setMounted]     = useState(false)
  const [focused, setFocused]     = useState<string|null>(null)
  const [logoUrl, setLogoUrl]     = useState('')
  const [orgName, setOrgName]     = useState('Digital Signage CMS')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setMounted(true)
    try {
      const logo = localStorage.getItem('ds_logo_url')
      const org  = localStorage.getItem('ds_org_name')
      if (logo) setLogoUrl(logo)
      if (org && org !== 'สำนักงาน...') setOrgName(org)
    } catch {}
    // Particle animation
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let animId: number
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight }
    resize()
    window.addEventListener('resize', resize)

    const particles = Array.from({length: 60}, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      o: Math.random() * 0.4 + 0.1,
    }))

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.dx; p.y += p.dy
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(148,163,255,${p.o})`
        ctx.fill()
      })
      // Draw connections
      particles.forEach((a, i) => {
        particles.slice(i+1).forEach(b => {
          const d = Math.hypot(a.x-b.x, a.y-b.y)
          if (d < 80) {
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.strokeStyle = `rgba(148,163,255,${0.08*(1-d/80)})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        })
      })
      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: pass }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        localStorage.setItem('ds_auth_user', JSON.stringify(data.user))
        router.replace('/dashboard')
      } else {
        setError(data.error ?? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง')
        setLoading(false)
      }
    } catch {
      setError('ไม่สามารถเชื่อมต่อ server ได้')
      setLoading(false)
    }
  }

  return (
    <div suppressHydrationWarning className="min-h-screen flex" style={{fontFamily:"'DM Sans', 'Noto Sans Thai', sans-serif", background:'#080c16'}}>

      {/* ── Left Panel ── */}
      <div className="hidden lg:flex flex-col w-[520px] flex-shrink-0 relative overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full"/>

        {/* Deep gradient overlays */}
        <div className="absolute inset-0" style={{background:'linear-gradient(160deg,#080c16 0%,#0d1535 40%,#0a1128 100%)'}}/>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full" style={{background:'radial-gradient(ellipse at 20% 30%, rgba(79,142,247,0.12) 0%, transparent 60%)'}}/>
          <div className="absolute top-0 left-0 w-full h-full" style={{background:'radial-gradient(ellipse at 80% 80%, rgba(167,139,250,0.08) 0%, transparent 50%)'}}/>
        </div>

        {/* Horizontal accent line */}
        <div className="absolute top-0 left-0 right-0 h-px" style={{background:'linear-gradient(90deg,transparent,rgba(79,142,247,0.6),transparent)'}}/>

        <div className="relative z-10 flex flex-col h-full p-14">

          {/* Logo mark */}
          <div className="mb-auto">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10">
                <div className="absolute inset-0 rounded-xl" style={{background:'linear-gradient(135deg,#4f8ef7,#7c3aed)', opacity:0.9}}/>
                <div className="absolute inset-0 rounded-xl flex items-center justify-center">
                  <span className="text-white font-black text-sm tracking-tighter">DS</span>
                </div>
                <div className="absolute -inset-0.5 rounded-xl opacity-50" style={{background:'linear-gradient(135deg,#4f8ef7,#7c3aed)', filter:'blur(6px)', zIndex:-1}}/>
              </div>
              <div>
                <p className="text-white font-bold text-sm tracking-wide">Digital Signage CMS</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{boxShadow:'0 0 6px #34d399'}}/>
                  <p className="text-xs" style={{color:'rgba(255,255,255,0.3)'}}>v2.0 · BrightSign + NX Witness</p>
                </div>
              </div>
            </div>
          </div>

          {/* Main copy */}
          <div className="py-16">
            <div className="flex items-center gap-2 mb-6">
              <div className="h-px flex-1 max-w-8" style={{background:'rgba(79,142,247,0.5)'}}/>
              <span className="text-xs font-semibold tracking-[0.2em] uppercase" style={{color:'#4f8ef7'}}>Enterprise Platform</span>
            </div>

            <h1 className="font-black leading-none mb-6" style={{fontSize:'clamp(2.5rem,4vw,3.5rem)', letterSpacing:'-0.03em'}}>
              <span className="text-white block">ควบคุม</span>
              <span className="text-white block">ป้ายดิจิทัล</span>
              <span className="block" style={{
                background:'linear-gradient(90deg, #4f8ef7 0%, #a78bfa 50%, #34d399 100%)',
                WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text'
              }}>ได้ทุกที่</span>
            </h1>

            <p className="text-sm leading-relaxed" style={{color:'rgba(255,255,255,0.35)', maxWidth:'28ch'}}>
              ระบบบริหารจัดการป้ายประชาสัมพันธ์<br/>ดิจิทัลระดับองค์กร รองรับ BrightSign<br/>และกล้อง NX Witness CCTV
            </p>
          </div>

          {/* Bottom stat strip */}
          <div className="grid grid-cols-3 gap-3">
            {[
              {v:'∞', l:'Layouts', c:'#4f8ef7'},
              {v:'24/7', l:'Monitoring', c:'#34d399'},
              {v:'4K', l:'Resolution', c:'#a78bfa'},
            ].map(s => (
              <div key={s.l} className="rounded-2xl p-4 text-center" style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)'}}>
                <p className="text-xl font-black" style={{color:s.c}}>{s.v}</p>
                <p className="text-[10px] mt-1 font-medium tracking-wide" style={{color:'rgba(255,255,255,0.3)'}}>{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex items-center justify-center p-8 relative" style={{background:'#f0f4ff'}}>

        {/* Noise texture overlay */}
        <div className="absolute inset-0 opacity-[0.015] pointer-events-none" style={{backgroundImage:"url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")"}}/>

        {/* Subtle gradient blob */}
        <div className="absolute top-0 right-0 w-96 h-96 pointer-events-none" style={{background:'radial-gradient(circle at top right, rgba(79,142,247,0.08), transparent 70%)'}}/>
        <div className="absolute bottom-0 left-0 w-64 h-64 pointer-events-none" style={{background:'radial-gradient(circle at bottom left, rgba(167,139,250,0.06), transparent 70%)'}}/>

        <div suppressHydrationWarning className="w-full max-w-[380px] relative z-10" style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(16px)',
          transition: 'opacity 0.6s ease, transform 0.6s ease',
        }}>

          {/* Card */}
          <div className="rounded-3xl p-8" style={{background:'white', boxShadow:'0 24px 64px rgba(13,21,53,0.12), 0 4px 16px rgba(13,21,53,0.06)', border:'1px solid rgba(226,232,255,0.8)'}}>

            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-2 mb-7">
              <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0"
                style={{background: logoUrl ? 'white' : 'linear-gradient(135deg,#4f8ef7,#7c3aed)', border:'1px solid #e2e8f0'}}>
                {logoUrl
                  ? <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-1"/>
                  : <div className="w-full h-full flex items-center justify-center">
                      <span className="text-white font-black text-xs">DS</span>
                    </div>
                }
              </div>
              <span className="font-bold text-slate-800 text-sm">{orgName}</span>
            </div>

            {/* Header */}
            <div className="mb-7">
              <h2 className="font-black text-slate-900 mb-1.5" style={{fontSize:'1.6rem', letterSpacing:'-0.03em'}}>เข้าสู่ระบบ</h2>
              <p className="text-sm" style={{color:'#94a3b8'}}>ยินดีต้อนรับสู่ระบบบริหารจัดการ</p>
            </div>

            {/* ThaID */}
            <button type="button" onClick={() => setThaiIDMsg(v => !v)}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all mb-3"
              style={{
                background: thaiIDMsg ? '#fffbeb' : 'linear-gradient(135deg,#f8faff,#eef2ff)',
                border: `1.5px solid ${thaiIDMsg ? '#fde68a' : '#e0e8ff'}`,
                boxShadow:'0 2px 8px rgba(79,142,247,0.08)'
              }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{background:'linear-gradient(135deg,#005a9e,#0078d4)', boxShadow:'0 4px 12px rgba(0,120,212,0.3)'}}>
                <span className="text-white font-black text-[11px] tracking-tight">TH<br className="hidden"/>ID</span>
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-slate-800">เข้าสู่ระบบด้วย ThaID</p>
                <p className="text-xs" style={{color:'#94a3b8'}}>Digital ID มาตรฐาน ETDA</p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-lg font-bold" style={{background:'#fef3c7',color:'#d97706'}}>เร็วๆ นี้</span>
            </button>

            {thaiIDMsg && (
              <div className="mb-4 p-3 rounded-xl flex items-start gap-2" style={{background:'#fffbeb', border:'1px solid #fde68a'}}>
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5"/>
                <p className="text-xs" style={{color:'#92400e'}}>ThaID อยู่ระหว่างการพัฒนา กรุณาใช้อีเมลและรหัสผ่าน</p>
              </div>
            )}

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{background:'#e8eeff'}}/>
              <span className="text-xs font-semibold" style={{color:'#b0bedd'}}>หรือ</span>
              <div className="flex-1 h-px" style={{background:'#e8eeff'}}/>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {[
                {id:'email', label:'อีเมล / Username', type:'text', value:email, onChange:(v:string)=>{setEmail(v);setError('');setThaiIDMsg(false)}, placeholder:'email@agency.go.th', autoComplete:'username'},
                {id:'pass', label:'รหัสผ่าน', type:showPass?'text':'password', value:pass, onChange:(v:string)=>{setPass(v);setError('')}, placeholder:'••••••••', autoComplete:'current-password'},
              ].map(f => (
                <div key={f.id}>
                  <label className="block text-xs font-bold mb-2 tracking-wide" style={{color:'#64748b'}}>{f.label}</label>
                  <div className="relative">
                    <input type={f.type} value={f.value}
                      onChange={e => f.onChange(e.target.value)}
                      onFocus={() => setFocused(f.id)}
                      onBlur={() => setFocused(null)}
                      className="w-full px-4 py-3 rounded-2xl text-sm outline-none transition-all"
                      style={{
                        background: focused===f.id ? '#f8faff' : '#f5f7ff',
                        border: `1.5px solid ${focused===f.id ? '#4f8ef7' : '#e2e8f0'}`,
                        boxShadow: focused===f.id ? '0 0 0 3px rgba(79,142,247,0.1)' : 'none',
                        paddingRight: f.id==='pass' ? '3rem' : '1rem',
                      }}
                      placeholder={f.placeholder} required autoComplete={f.autoComplete}/>
                    {f.id==='pass' && (
                      <button type="button" onClick={() => setShowPass(s=>!s)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors" style={{color:'#94a3b8'}}>
                        {showPass ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl text-sm" style={{background:'#fff1f2', border:'1px solid #fecdd3', color:'#e11d48'}}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0"/>{error}
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-sm transition-all disabled:opacity-60"
                style={{
                  background: 'linear-gradient(135deg, #1d4ed8 0%, #4f8ef7 100%)',
                  boxShadow: '0 8px 24px rgba(79,142,247,0.35), 0 2px 6px rgba(79,142,247,0.2)',
                  letterSpacing: '0.01em',
                }}>
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>กำลังตรวจสอบ...</>
                  : <>เข้าสู่ระบบ <ArrowRight className="w-4 h-4"/></>
                }
              </button>
            </form>
          </div>

          {/* Demo accounts below card */}
          <div className="mt-4 rounded-2xl overflow-hidden" style={{background:'rgba(255,255,255,0.7)', backdropFilter:'blur(12px)', border:'1px solid rgba(226,232,255,0.9)', boxShadow:'0 4px 16px rgba(13,21,53,0.06)'}}>
            <div className="px-4 py-2.5" style={{borderBottom:'1px solid #eef2ff'}}>
              <p className="text-[10px] font-bold tracking-[0.15em] uppercase" style={{color:'#94a3b8'}}>บัญชีทดสอบ · คลิกเพื่อเลือก</p>
            </div>
            {DEMO_ACCOUNTS.map((a, i) => (
              <button key={a.user} type="button" onClick={() => { setEmail(a.user); setPass(a.pass) }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left group transition-all"
                style={{borderBottom: i < DEMO_ACCOUNTS.length-1 ? '1px solid #f1f5ff' : 'none'}}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                  style={{background:a.color, boxShadow:`0 3px 8px ${a.color}40`}}>
                  {a.initial}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate" style={{color:'#334155'}}>{a.user}</p>
                  <p className="text-[11px]" style={{color:'#94a3b8'}}>{a.role}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all" style={{color:'#4f8ef7'}}/>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}