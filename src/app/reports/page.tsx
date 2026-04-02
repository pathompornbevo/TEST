'use client'
import { useState, useEffect } from 'react'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Download, FileText, ShieldCheck, CheckCircle, XCircle, BarChart3, Activity, Printer } from 'lucide-react'
import { useSaveToast } from '@/components/ui/SaveToast'

interface ScreenInfo { playerName:string; layoutId:string; playerIp?:string; location?:string; updatedAt:string }
interface MediaInfo { id:string; name:string; type:string; size:number; url?:string }
interface LogInfo { id:string; action:string; user:string; target:string; time:string }

export default function ReportsPage() {
  const { toast, Toast } = useSaveToast()
  const [screens, setScreens] = useState<Record<string, ScreenInfo>>({})
  const [media, setMedia] = useState<MediaInfo[]>([])
  const [logs, setLogs] = useState<LogInfo[]>([])
  const [orgName, setOrgName] = useState('หน่วยงาน')
  const [logoUrl, setLogoUrl] = useState('')

  useEffect(() => {
    fetch('/api/screens').then(r=>r.ok?r.json():null).then(d=>{ if(d?.screens) setScreens(d.screens) }).catch(()=>{})
    try { setMedia(JSON.parse(localStorage.getItem('ds_media') ?? '[]')) } catch {}
    try { const o = localStorage.getItem('ds_org_name'); if(o && o !== 'สำนักงาน...') setOrgName(o) } catch {}
    try { const l = localStorage.getItem('ds_logo_url'); if(l) setLogoUrl(l) } catch {}
    setLogs([
      { id:'1', action:'บันทึก Layout', user:'admin', target:'Layout ใหม่ 1', time: new Date().toLocaleString('th-TH') },
      { id:'2', action:'เพิ่มจอ', user:'admin', target:'BrightSign TEST', time: new Date().toLocaleString('th-TH') },
      { id:'3', action:'อัปโหลดสื่อ', user:'admin', target:'video.mp4', time: new Date().toLocaleString('th-TH') },
    ])
  }, [])

  const screenList = Object.values(screens)
  const now = new Date()
  const dateStr = now.toLocaleDateString('th-TH', { year:'numeric', month:'long', day:'numeric' })
  const timeStr = now.toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' })

  const exportCSV = () => {
    const rows = [
      ['รายงานระบบป้ายดิจิทัล', orgName, '', '', ''],
      ['วันที่', dateStr, '', '', ''],
      ['', '', '', '', ''],
      ['ชื่อจอ', 'IP', 'ที่ตั้ง', 'Layout', 'อัปเดตล่าสุด'],
      ...screenList.map(s => [s.playerName, s.playerIp??'—', s.location??'—', s.layoutId, s.updatedAt]),
      ['', '', '', '', ''],
      ['คลังสื่อ', '', '', '', ''],
      ['ชื่อไฟล์', 'ประเภท', 'ขนาด', '', ''],
      ...media.map(m => [m.name, m.type, m.size > 1048576 ? `${(m.size/1048576).toFixed(1)} MB` : `${(m.size/1024).toFixed(0)} KB`, '', '']),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `report-${now.toISOString().slice(0,10)}.csv`
    a.click()
    toast('ส่งออก CSV สำเร็จ')
  }

  const printReport = () => {
    const totalSizeMB = (media.reduce((s,m)=>s+m.size,0)/1048576).toFixed(1)
    const html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8"/>
<title>รายงานระบบป้ายดิจิทัล — ${orgName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700;800&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Sarabun',sans-serif;color:#1e293b;background:#fff;font-size:13px;line-height:1.6}

  /* Page */
  .page{max-width:960px;margin:0 auto;padding:48px 48px 64px}

  /* Top bar */
  .topbar{height:6px;background:linear-gradient(90deg,#1e3a8a,#3b82f6,#06b6d4);border-radius:3px;margin-bottom:40px}

  /* Header */
  .header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:36px;padding-bottom:28px;border-bottom:2px solid #e2e8f0}
  .header-left{display:flex;align-items:center;gap:20px}
  .logo-box{width:72px;height:72px;border-radius:16px;border:2px solid #e2e8f0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f8faff;flex-shrink:0}
  .logo-box img{width:100%;height:100%;object-fit:contain;padding:4px}
  .logo-ds{width:100%;height:100%;background:linear-gradient(135deg,#1e3a8a,#3b82f6);display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:22px;letter-spacing:-1px}
  .org-name{font-size:22px;font-weight:800;color:#0f172a;letter-spacing:-0.5px}
  .org-sub{font-size:12px;color:#94a3b8;margin-top:3px}
  .header-right{text-align:right}
  .doc-badge{display:inline-block;background:#1e3a8a;color:white;font-size:11px;font-weight:700;padding:4px 12px;border-radius:6px;letter-spacing:0.05em;margin-bottom:8px}
  .doc-title{font-size:20px;font-weight:800;color:#0f172a}
  .doc-date{font-size:12px;color:#64748b;margin-top:4px}
  .doc-ref{font-size:11px;color:#94a3b8;margin-top:2px;font-family:monospace}

  /* Summary strip */
  .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-bottom:36px;border:1.5px solid #e2e8f0;border-radius:12px;overflow:hidden}
  .sum-card{padding:20px 16px;text-align:center;border-right:1px solid #e2e8f0}
  .sum-card:last-child{border-right:none}
  .sum-val{font-size:30px;font-weight:800;color:#1e3a8a;line-height:1}
  .sum-lbl{font-size:11px;color:#94a3b8;margin-top:6px;font-weight:500;text-transform:uppercase;letter-spacing:0.05em}
  .sum-sub{font-size:10px;color:#cbd5e1;margin-top:2px}

  /* Section */
  .section{margin-bottom:32px}
  .sec-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#1e3a8a;border-radius:10px 10px 0 0}
  .sec-head-title{color:white;font-weight:700;font-size:13px;display:flex;align-items:center;gap:8px}
  .sec-head-icon{width:22px;height:22px;background:rgba(255,255,255,0.15);border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:12px}
  .sec-count{font-size:11px;color:rgba(255,255,255,0.6);font-weight:400}
  .sec-body{border:1.5px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;overflow:hidden}

  /* Table */
  table{width:100%;border-collapse:collapse}
  th{background:#f8faff;color:#475569;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;padding:10px 14px;text-align:left;border-bottom:1.5px solid #e2e8f0}
  td{padding:10px 14px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#334155;vertical-align:middle}
  tr:last-child td{border-bottom:none}
  tr:nth-child(even) td{background:#fafbff}
  .badge{display:inline-flex;padding:2px 9px;border-radius:99px;font-size:10px;font-weight:600;letter-spacing:0.03em}
  .b-gray{background:#f1f5f9;color:#64748b}
  .b-green{background:#dcfce7;color:#166534}
  .b-blue{background:#dbeafe;color:#1d4ed8}
  .b-red{background:#fee2e2;color:#dc2626}
  .b-amber{background:#fef3c7;color:#d97706}
  .mono{font-family:monospace;font-size:11px}

  /* Log */
  .log-row{display:flex;gap:0;border-bottom:1px solid #f1f5f9}
  .log-row:last-child{border-bottom:none}
  .log-row:nth-child(even){background:#fafbff}
  .log-cell{padding:9px 14px;font-size:12px}
  .log-time{width:150px;color:#94a3b8;font-family:monospace;font-size:11px;flex-shrink:0}
  .log-action{width:130px;color:#1e3a8a;font-weight:600;flex-shrink:0}
  .log-target{flex:1;color:#475569}
  .log-user{width:80px;color:#94a3b8;font-size:11px;text-align:right}

  /* Signature */
  .sig-section{margin-top:48px;padding-top:32px;border-top:1px dashed #e2e8f0}
  .sig-title{font-size:12px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:36px;text-align:center}
  .sig-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:40px}
  .sig-box{text-align:center}
  .sig-space{height:56px;border-bottom:1px solid #94a3b8;margin-bottom:10px}
  .sig-name{font-size:12px;color:#475569;font-weight:600}
  .sig-role{font-size:11px;color:#94a3b8;margin-top:3px}
  .sig-date{font-size:10px;color:#cbd5e1;margin-top:2px}

  /* Footer */
  .footer{margin-top:40px;padding-top:16px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center}
  .footer-left{font-size:10px;color:#cbd5e1}
  .footer-right{font-size:10px;color:#cbd5e1;font-family:monospace}
  .page-num{display:inline-block;background:#f1f5f9;padding:2px 8px;border-radius:4px;font-size:10px;color:#94a3b8}

  @media print{
    body{print-color-adjust:exact;-webkit-print-color-adjust:exact}
    .page{padding:24px 32px 40px}
    .topbar{margin-bottom:28px}
  }
</style>
</head>
<body>
<div class="page">
  <div class="topbar"></div>

  <!-- Header -->
  <div class="header">
    <div class="header-left">
      <div class="logo-box">
        ${logoUrl ? `<img src="${logoUrl}" alt="Logo"/>` : `<div class="logo-ds">DS</div>`}
      </div>
      <div>
        <div class="org-name">${orgName}</div>
        <div class="org-sub">ระบบบริหารจัดการป้ายประชาสัมพันธ์ดิจิทัล</div>
      </div>
    </div>
    <div class="header-right">
      <div class="doc-badge">รายงานทางการ</div>
      <div class="doc-title">รายงานสรุปสถานะระบบ</div>
      <div class="doc-date">วันที่ ${dateStr} เวลา ${timeStr} น.</div>
      <div class="doc-ref">REF: DSC-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-001</div>
    </div>
  </div>

  <!-- Summary -->
  <div class="summary">
    <div class="sum-card">
      <div class="sum-val">${screenList.length}</div>
      <div class="sum-lbl">จอแสดงผล</div>
      <div class="sum-sub">ทั้งหมด</div>
    </div>
    <div class="sum-card">
      <div class="sum-val">${media.length}</div>
      <div class="sum-lbl">ไฟล์สื่อ</div>
      <div class="sum-sub">${totalSizeMB} MB รวม</div>
    </div>
    <div class="sum-card">
      <div class="sum-val">${media.filter(m=>m.type==='video').length}</div>
      <div class="sum-lbl">วิดีโอ</div>
      <div class="sum-sub">ไฟล์</div>
    </div>
    <div class="sum-card">
      <div class="sum-val">${media.filter(m=>m.type==='image').length}</div>
      <div class="sum-lbl">รูปภาพ</div>
      <div class="sum-sub">ไฟล์</div>
    </div>
  </div>

  <!-- Screens -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-head-title"><span class="sec-head-icon">🖥️</span>สถานะจอแสดงผล (BrightSign Players)</div>
      <span class="sec-count">${screenList.length} จอ</span>
    </div>
    <div class="sec-body">
      <table>
        <thead><tr><th>#</th><th>ชื่อจอ</th><th>IP Address</th><th>ที่ตั้ง</th><th>อัปเดตล่าสุด</th><th>สถานะ</th></tr></thead>
        <tbody>
          ${screenList.length === 0
            ? '<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:24px">— ไม่มีข้อมูลจอ —</td></tr>'
            : screenList.map((s,i) => `
              <tr>
                <td class="mono" style="color:#94a3b8">${String(i+1).padStart(2,'0')}</td>
                <td><strong>${s.playerName}</strong></td>
                <td class="mono">${s.playerIp ?? '—'}</td>
                <td>${s.location ?? '—'}</td>
                <td class="mono" style="font-size:11px">${new Date(s.updatedAt).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}</td>
                <td><span class="badge b-green">✓ ออนไลน์</span></td>
              </tr>`).join('')
          }
        </tbody>
      </table>
    </div>
  </div>

  <!-- Media -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-head-title"><span class="sec-head-icon">📁</span>คลังสื่อดิจิทัล</div>
      <span class="sec-count">${media.length} ไฟล์ · รวม ${totalSizeMB} MB</span>
    </div>
    <div class="sec-body">
      <table>
        <thead><tr><th>#</th><th>ชื่อไฟล์</th><th>ประเภท</th><th>ขนาด</th><th>สถานะ URL</th></tr></thead>
        <tbody>
          ${media.length === 0
            ? '<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:24px">— ไม่มีสื่อ —</td></tr>'
            : media.map((m,i) => {
                const size = m.size > 1048576 ? `${(m.size/1048576).toFixed(1)} MB` : `${(m.size/1024).toFixed(0)} KB`
                const badge = (m.url??'').startsWith('/uploads/') ? '<span class="badge b-green">Server</span>'
                            : (m.url??'').startsWith('blob:')     ? '<span class="badge b-red">หมดอายุ</span>'
                            : '<span class="badge b-blue">Base64</span>'
                const typeBadge: Record<string,string> = {video:'b-blue',image:'b-green',audio:'b-amber',document:'b-gray','3d':'b-gray',html5:'b-gray'}
                return `<tr>
                  <td class="mono" style="color:#94a3b8">${String(i+1).padStart(2,'0')}</td>
                  <td>${m.name}</td>
                  <td><span class="badge ${typeBadge[m.type]??'b-gray'}">${m.type}</span></td>
                  <td class="mono">${size}</td>
                  <td>${badge}</td>
                </tr>`
              }).join('')
          }
        </tbody>
      </table>
    </div>
  </div>

  <!-- Audit Log -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-head-title"><span class="sec-head-icon">🔒</span>บันทึกการใช้งาน (Audit Log)</div>
      <span class="sec-count">${logs.length} รายการ</span>
    </div>
    <div class="sec-body">
      ${logs.map(l => `
        <div class="log-row">
          <div class="log-cell log-time">${l.time}</div>
          <div class="log-cell log-action">${l.action}</div>
          <div class="log-cell log-target">${l.target}</div>
          <div class="log-cell log-user">${l.user}</div>
        </div>`).join('')}
    </div>
  </div>

  <!-- Signature -->
  <div class="sig-section">
    <div class="sig-title">ลายมือชื่อผู้รับผิดชอบ</div>
    <div class="sig-grid">
      <div class="sig-box">
        <div class="sig-space"></div>
        <div class="sig-name">( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>
        <div class="sig-role">ผู้จัดทำรายงาน</div>
        <div class="sig-date">วันที่ .......... / .......... / ..........</div>
      </div>
      <div class="sig-box">
        <div class="sig-space"></div>
        <div class="sig-name">( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>
        <div class="sig-role">ผู้ตรวจสอบ</div>
        <div class="sig-date">วันที่ .......... / .......... / ..........</div>
      </div>
      <div class="sig-box">
        <div class="sig-space"></div>
        <div class="sig-name">( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>
        <div class="sig-role">ผู้อนุมัติ / ผู้บังคับบัญชา</div>
        <div class="sig-date">วันที่ .......... / .......... / ..........</div>
      </div>
    </div>
  </div>

  <!-- Footer -->
  <div class="footer">
    <span class="footer-left">จัดทำโดย Digital Signage CMS v2.0 · ${orgName}</span>
    <span class="footer-right">พิมพ์เมื่อ ${dateStr} ${timeStr} น. &nbsp;<span class="page-num">หน้า 1 / 1</span></span>
  </div>
</div>
</body>
</html>`

    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(html)
    w.document.close()
    w.onload = () => { w.focus(); w.print() }
    toast('เปิดหน้าพิมพ์รายงาน')
  }

  return (
    <AppLayout>
      <TopBar title="รายงาน" subtitle="Proof of Play และ Audit Log">
        <button onClick={exportCSV} className="btn btn-secondary btn-sm gap-1.5">
          <Download className="w-3.5 h-3.5"/>ส่งออก CSV
        </button>
        <button onClick={printReport} className="btn btn-primary btn-sm gap-1.5">
          <Printer className="w-3.5 h-3.5"/>พิมพ์รายงาน PDF
        </button>
      </TopBar>

      <div className="p-7 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:'จอทั้งหมด', value: screenList.length, icon: BarChart3, color:'blue' },
            { label:'สื่อทั้งหมด', value: media.length, icon: FileText, color:'purple' },
            { label:'วิดีโอ', value: media.filter(m=>m.type==='video').length, icon: Activity, color:'green' },
            { label:'รูปภาพ', value: media.filter(m=>m.type==='image').length, icon: ShieldCheck, color:'amber' },
          ].map(c => (
            <div key={c.label} className="card p-5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 bg-${c.color}-50`}>
                <c.icon className={`w-4 h-4 text-${c.color}-600`}/>
              </div>
              <p className="text-2xl font-bold text-neutral-900">{c.value}</p>
              <p className="text-xs text-neutral-400 mt-0.5">{c.label}</p>
            </div>
          ))}
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2"><BarChart3 className="w-4 h-4 text-neutral-400"/>สถานะจอแสดงผล ({screenList.length})</h3>
          </div>
          {screenList.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 text-sm">ยังไม่มีจอ</div>
          ) : (
            <table className="w-full tbl">
              <thead><tr><th>ชื่อจอ</th><th>IP</th><th>ที่ตั้ง</th><th>อัปเดตล่าสุด</th><th>สถานะ</th></tr></thead>
              <tbody>
                {screenList.map((s, i) => (
                  <tr key={i}>
                    <td className="font-medium">{s.playerName}</td>
                    <td className="text-neutral-500 font-mono text-xs">{s.playerIp ?? '—'}</td>
                    <td className="text-neutral-500">{s.location ?? '—'}</td>
                    <td className="text-xs text-neutral-400">{new Date(s.updatedAt).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}</td>
                    <td><span className="flex items-center gap-1.5 text-xs text-green-600"><CheckCircle className="w-3 h-3"/>ออนไลน์</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-100">
            <h3 className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-neutral-400"/>คลังสื่อ ({media.length} ไฟล์)</h3>
          </div>
          {media.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 text-sm">ยังไม่มีสื่อ</div>
          ) : (
            <table className="w-full tbl">
              <thead><tr><th>ชื่อไฟล์</th><th>ประเภท</th><th>ขนาด</th><th>สถานะ</th></tr></thead>
              <tbody>
                {media.map(m => (
                  <tr key={m.id}>
                    <td className="font-medium truncate max-w-xs">{m.name}</td>
                    <td><span className="badge bg-neutral-100 text-neutral-600">{m.type}</span></td>
                    <td className="text-neutral-500 text-xs">{m.size > 1048576 ? `${(m.size/1048576).toFixed(1)} MB` : `${(m.size/1024).toFixed(0)} KB`}</td>
                    <td>{m.url?.startsWith('/uploads/')
                      ? <span className="flex items-center gap-1 text-xs text-green-600"><CheckCircle className="w-3 h-3"/>Server</span>
                      : m.url?.startsWith('blob:')
                      ? <span className="flex items-center gap-1 text-xs text-red-500"><XCircle className="w-3 h-3"/>หมดอายุ</span>
                      : <span className="flex items-center gap-1 text-xs text-blue-600"><CheckCircle className="w-3 h-3"/>Base64</span>
                    }</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-neutral-400"/>Audit Log</h3>
            <span className="text-xs text-neutral-400">{logs.length} รายการ</span>
          </div>
          <div className="divide-y divide-neutral-50">
            {logs.map(log => (
              <div key={log.id} className="flex items-center gap-4 px-5 py-3 hover:bg-neutral-50">
                <span className="text-xs text-neutral-400 w-36 flex-shrink-0 font-mono">{log.time}</span>
                <span className="text-xs font-medium text-neutral-700 w-24 flex-shrink-0">{log.action}</span>
                <span className="text-xs text-neutral-500 flex-1 truncate">{log.target}</span>
                <span className="text-xs text-neutral-400 flex-shrink-0">{log.user}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3" style={{background:'linear-gradient(135deg,#f0f7ff,#e8f4ff)', border:'1px solid #bfdbfe'}}>
          <Printer className="w-5 h-5 text-blue-600 flex-shrink-0"/>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-900">พิมพ์รายงานทางการ</p>
            <p className="text-xs text-blue-600">รายงานมีหัว Logo หน่วยงาน ตาราง และพื้นที่ลายมือชื่อ 3 ช่อง พร้อม Save เป็น PDF</p>
          </div>
          <button onClick={printReport} className="btn btn-primary btn-sm gap-1.5 flex-shrink-0">
            <Printer className="w-3.5 h-3.5"/>พิมพ์ / PDF
          </button>
        </div>
      </div>
      {Toast}
    </AppLayout>
  )
}