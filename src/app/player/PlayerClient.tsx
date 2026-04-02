'use client'
import { useEffect, useState } from 'react'

export default function PlayerClient({ token }: { token: string }) {
  const [status, setStatus] = useState<'checking'|'notfound'|'redirecting'>('checking')

  useEffect(() => {
    if (!token) return

    const check = async () => {
      try {
        const res = await fetch(`/api/token?t=${encodeURIComponent(token)}`, { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (data.found && data.displayUrl) {
            setStatus('redirecting')
            window.location.href = data.displayUrl
            return true
          }
        }
        setStatus('notfound')
        return false
      } catch {
        setStatus('notfound')
        return false
      }
    }

    check()
    const t = setInterval(async () => {
      const found = await check()
      if (found) clearInterval(t)
    }, 5000)
    return () => clearInterval(t)
  }, [token])

  if (!token) return (
    <div style={styles.wrap}>
      <div style={{ fontSize:48 }}>📺</div>
      <p style={styles.text}>ไม่พบ token</p>
      <p style={styles.sub}>ตรวจสอบ index.html ใน SD card</p>
    </div>
  )

  if (status === 'redirecting') return (
    <div style={styles.wrap}>
      <div style={{ fontSize:48 }}>✅</div>
      <p style={styles.text}>พบจอแสดงผล</p>
      <p style={styles.sub}>กำลังโหลด...</p>
    </div>
  )

  return (
    <div style={styles.wrap}>
      <div style={{ fontSize:48 }}>⏳</div>
      <p style={styles.text}>จอนี้ยังไม่ได้ลงทะเบียนในระบบ</p>
      <p style={styles.sub}>กรุณาเพิ่มจอใน CMS → จัดการจอ → ใส่ token:</p>
      <p style={{ ...styles.sub, color:'#aaa', fontWeight:'bold', marginTop:4 }}>{token}</p>
      <p style={{ ...styles.sub, marginTop:16, color:'#555' }}>
        {status === 'checking' ? 'กำลังตรวจสอบ...' : 'กำลังรอ... ตรวจสอบทุก 5 วินาที'}
      </p>
    </div>
  )
}

const styles = {
  wrap: {
    background:'#050505', color:'#666',
    fontFamily:'monospace',
    display:'flex', alignItems:'center', justifyContent:'center',
    height:'100vh', flexDirection:'column' as const, gap:8
  },
  text: { fontSize:15, color:'#777', marginTop:8 },
  sub:  { fontSize:12, color:'#444' }
}
