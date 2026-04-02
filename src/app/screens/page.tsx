'use client'
import { useState, useEffect } from 'react'
import { useSaveToast } from '@/components/ui/SaveToast'
import AppLayout, { TopBar } from '@/components/layout/AppLayout'
import { Monitor, Plus, Download, Check, Copy, ChevronDown, ChevronUp, Eye, Tv2, Link2, Trash2, Edit2, X } from 'lucide-react'
import { useLayouts } from '@/lib/useStore'
import { generateToken, generateScreenId } from '@/lib/data'

const AUTORUN = `' autorun.brs
Sub Main()
    CreateDirectory("SD:/brightsign-dumps")
    mp = CreateObject("roMessagePort")
    vidmode = CreateObject("roVideoMode")
    w = vidmode.GetResX()
    h = vidmode.GetResY()
    r = CreateObject("roRectangle", 0, 0, w, h)
    config = { nodejs_enabled: true, url: "file:///sd:/index.html", port: mp }
    widget = CreateObject("roHtmlWidget", r, config)
    widget.Show()
    While true
        msg = Wait(0, mp)
    End While
End Sub`

function makeIndexHtml(token: string, serverUrl: string) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>DS CMS Player</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body { width:100%; height:100%; background:#000; overflow:hidden; }
    .zone { position:absolute; overflow:hidden; background:#000; }
    .zone video, .zone img { width:100%; height:100%; object-fit:cover; display:block; }
    #status { position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
      color:#555; font-family:monospace; font-size:14px; text-align:center; line-height:2.2; }
    #clock { position:fixed; top:10px; right:16px; color:#fff; font-family:monospace;
      font-size:18px; font-weight:700; background:rgba(0,0,0,0.6);
      padding:4px 14px; border-radius:8px; z-index:9999; }
  </style>
</head>
<body>
<div id="clock"></div>
<div id="status">⏳ กำลังเชื่อมต่อ...</div>
<script>
const TOKEN = '${token}';
const CMS   = '${serverUrl}';
const POLL  = 5000;
const PING  = 30000;
let screenId='', lastSig='', blobCache={}, nxCfg=null, zones=new Map();

setInterval(()=>{
  const n=new Date();
  document.getElementById('clock').textContent=
    n.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',second:'2-digit'})+' '+
    n.toLocaleDateString('th-TH',{weekday:'short',day:'numeric',month:'short'});
},1000);

const setStatus=m=>{const e=document.getElementById('status');e.style.display='block';e.textContent=m};
const hideStatus=()=>{document.getElementById('status').style.display='none'};

async function get(url){
  try{const r=await fetch(url,{cache:'no-store'});return r.ok?r.json():null}catch{return null}
}
async function post(url,d){
  try{await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})}catch{}
}

async function toBlob(url){
  if(!url)return null;
  if(blobCache[url])return blobCache[url];
  try{
    const r=await fetch(url,{cache:'no-store'});
    if(!r.ok)return url;
    const b=URL.createObjectURL(await r.blob());
    blobCache[url]=b;return b;
  }catch{return url}
}

function resolveUrl(c,media){
  // Priority 1: if zone already has a valid /uploads/ URL, use it directly
  if(c.mediaUrl&&!c.mediaUrl.startsWith('blob:')&&c.mediaUrl.length>4){
    const url=c.mediaUrl.startsWith('/')?CMS+c.mediaUrl:c.mediaUrl;
    return url;
  }
  // Priority 2: lookup from media list by ID or name
  if(media&&(c.mediaId||c.mediaName)){
    const m=media.find(x=>x.id===c.mediaId)||media.find(x=>x.name===c.mediaName);
    if(m?.url&&!m.url.startsWith('blob:')){
      return m.url.startsWith('/')?CMS+m.url:m.url;
    }
  }
  return '';
}

async function snapUrl(id){
  if(!nxCfg)nxCfg=await get(CMS+'/api/nx/config');
  if(!nxCfg?.host)return null;
  const p=new URLSearchParams({id,host:nxCfg.host,port:nxCfg.port||'7001',
    user:nxCfg.username||'admin',pass:nxCfg.password||'',t:Date.now()});
  return CMS+'/api/nx/snapshot?'+p;
}

function clearZones(){
  zones.forEach(z=>{z.timers?.forEach(t=>{clearInterval(t);clearTimeout(t)});z.el?.remove()});
  zones.clear();
}

async function runPlaylist(el,pid,media){
  const d=await get(CMS+'/api/playlists');
  const pl=d?.playlists?.find(p=>p.id===pid);
  if(!pl?.items?.length){el.innerHTML='<div style="width:100%;height:100%;background:#111;display:flex;align-items:center;justify-content:center;color:#333;font-size:11px">Playlist ว่าง</div>';return[];}
  let idx=0;const timers=[];
  async function show(){
    el.innerHTML='';
    const item=pl.items[idx];
    const m=media?.find(x=>x.id===item.mediaId);
    const url=m?.url?(m.url.startsWith('/')?CMS+m.url:m.url):'';
    const dur=(item.duration||10)*1000;
    if(m?.type==='video'&&url){
      const src=await toBlob(url);
      const v=document.createElement('video');
      v.autoplay=true;v.muted=true;v.playsInline=true;v.loop=false;
      v.style.cssText='width:100%;height:100%;object-fit:cover;';
      v.src=src;el.appendChild(v);
      v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})});
      const t=setTimeout(next,Math.max(dur,3000));timers.push(t);v.onended=next;
    }else if(url){
      const img=document.createElement('img');
      img.src=url;img.style.cssText='width:100%;height:100%;object-fit:cover;';
      el.appendChild(img);const t=setTimeout(next,dur);timers.push(t);
    }
  }
  function next(){idx=(idx+1)%pl.items.length;show();}
  show();return timers;
}

function startCamera(el,id){
  el.style.position='relative';
  const img=document.createElement('img');img.style.cssText='width:100%;height:100%;object-fit:cover;';el.appendChild(img);
  const badge=document.createElement('div');
  badge.style.cssText='position:absolute;top:6px;left:8px;background:rgba(0,0,0,.7);color:#fff;font-size:10px;font-family:monospace;padding:2px 8px;border-radius:4px;display:flex;align-items:center;gap:4px;z-index:2;';
  badge.innerHTML='<span style="width:6px;height:6px;border-radius:50%;background:#f00;display:inline-block;animation:p 2s infinite"></span>LIVE';
  el.appendChild(badge);
  if(!document.getElementById('cs')){const s=document.createElement('style');s.id='cs';s.textContent='@keyframes p{0%,100%{opacity:1}50%{opacity:.3}}';document.head.appendChild(s);}
  const ref=async()=>{const u=await snapUrl(id);if(u)img.src=u;};ref();
  return setInterval(ref,2500);
}

async function renderLayout(layout,media){
  hideStatus();clearZones();
  for(const zone of(layout.zones||[])){
    const el=document.createElement('div');el.className='zone';
    el.style.cssText=\`left:\${zone.x}%;top:\${zone.y}%;width:\${zone.w}%;height:\${zone.h}%;z-index:\${zone.zIndex||1};\`;
    document.body.appendChild(el);
    const c=zone.content||{};const timers=[];
    if(c.type==='media'){
      const url=resolveUrl(c,media);
      if(c.mediaType==='video'&&url){
        setStatus('⬇ โหลดวิดีโอ...');
        const src=await toBlob(url);hideStatus();
        const v=document.createElement('video');
        v.autoplay=true;v.muted=true;v.playsInline=true;v.loop=true;
        v.style.cssText='width:100%;height:100%;object-fit:cover;';
        v.src=src;el.appendChild(v);
        v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})});
      }else if(url){
        const img=document.createElement('img');img.src=url;img.style.cssText='width:100%;height:100%;object-fit:cover;';el.appendChild(img);
      }
    }else if(c.type==='playlist'&&c.playlistId){
      const pts=await runPlaylist(el,c.playlistId,media);timers.push(...pts);
    }else if(c.type==='camera'&&c.cameraId){
      timers.push(startCamera(el,c.cameraId));
    }else if(c.type==='url'&&c.url){
      const iframe=document.createElement('iframe');iframe.src=c.url;iframe.style.cssText='width:100%;height:100%;border:none;';el.appendChild(iframe);
    }
    zones.set(zone.id,{el,timers});
  }
}

async function getLayout(media){
  const sched=await get(\`\${CMS}/api/schedule?screenId=\${screenId}\`);
  if(sched?.layoutId){
    const ls=await get(CMS+'/api/layouts-sync');
    const l=ls?.layouts?.find(x=>x.id===sched.layoutId);
    if(l)return l;
  }
  const s=await get(\`\${CMS}/api/display/screen?id=\${screenId}\`);
  return s?.layout??null;
}

async function poll(){
  const media=(await get(CMS+'/api/media/list'))?.media||[];
  const layout=await getLayout(media);
  if(!layout){setStatus('⏳ รอกำหนด Layout\nscreen: '+screenId);return;}
  const sig=layout.id+(layout.updatedAt||'')+JSON.stringify(layout.zones?.length);
  if(sig===lastSig)return;
  lastSig=sig;await renderLayout(layout,media);
}

async function boot(){
  setStatus('🔌 เชื่อมต่อ CMS...');
  const tok=await get(\`\${CMS}/api/token?t=\${TOKEN}\`);
  if(!tok?.found){setStatus('⏳ รอลงทะเบียน\ntoken: '+TOKEN);return;}
  screenId=tok.screenId;
  setInterval(()=>post(CMS+'/api/ping',{screenId}),PING);
  await poll();setInterval(poll,POLL);
}

boot();
</script>
</body>
</html>`
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(()=>setOk(false),2000) }}
      className="w-6 h-6 rounded flex items-center justify-center hover:bg-neutral-100">
      {ok ? <Check className="w-3 h-3 text-green-500"/> : <Copy className="w-3 h-3 text-neutral-400"/>}
    </button>
  )
}

function dl(name: string, content: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], {type:'text/plain'}))
  a.download = name; a.click()
}

// ── Add/Edit Screen Modal ─────────────────────────────────────────────────────
function ScreenModal({ initial, token, onSave, onClose }: {
  initial?: ScreenConfig & { token: string }
  token?: string
  onSave: (token: string, cfg: ScreenConfig) => void
  onClose: () => void
}) {
  const [form, setForm] = useState({
    name:       initial?.playerName ?? '',
    ip:         initial?.playerIp ?? '',
    location:   initial?.location ?? '',
    layoutId:   initial?.layoutId ?? '',
    customToken: initial?.token ?? '',
  })
  const [layouts] = useLayouts()
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(p=>({...p,[k]:e.target.value}))

  const submit = () => {
    if (!form.name) return
    // Use custom token if provided, otherwise generate new one
    const t = form.customToken?.trim() || initial?.token || token || generateToken()
    const sid = initial?.screenId ?? generateScreenId()
    onSave(t, {
      screenId: sid,
      layoutId: form.layoutId,
      playerName: form.name,
      playerIp: form.ip || undefined,
      location: form.location || undefined,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><Tv2 className="w-4 h-4 text-primary-600"/>{initial?'แก้ไขจอ':'เพิ่มจอใหม่'}</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-neutral-400"><X className="w-4 h-4"/></button>
        </div>
        <div className="space-y-3">
          <div><label className="label text-xs">ชื่อจอ *</label><input value={form.name} onChange={f('name')} className="input" placeholder="จอล็อบบี้ A"/></div>
          <div><label className="label text-xs">IP BrightSign</label><input value={form.ip} onChange={f('ip')} className="input" placeholder="192.168.1.101"/></div>
          <div><label className="label text-xs">ที่ตั้ง</label><input value={form.location} onChange={f('location')} className="input" placeholder="ชั้น 1 ล็อบบี้"/></div>
          <div><label className="label text-xs">Token (ถ้ามีอยู่แล้วใน SD card)</label>
            <input value={form.customToken} onChange={f('customToken')} className="input" placeholder="เช่น bs-8ejq2e7tlgptxm (เว้นว่างเพื่อสร้างใหม่)"/>
            <p className="text-xs text-neutral-400 mt-1">ใส่ token ที่แสดงบนจอ BrightSign หรือเว้นว่างเพื่อสร้าง token ใหม่</p>
          </div>
          <div><label className="label text-xs">Layout</label>
            <select value={form.layoutId} onChange={f('layoutId')} className="input">
              <option value="">— เลือก Layout —</option>
              {layouts.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
          <button onClick={submit} disabled={!form.name} className="flex-1 btn btn-primary justify-center">{initial?'บันทึก':'สร้างจอ'}</button>
        </div>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ScreensPage() {
  const [screenMap, setScreenMap] = useState<Record<string,any>>({})
  
  const loadScreens = () => {
    fetch('/api/screens').then(r=>r.ok?r.json():null).then(d=>{
      if (d?.screens) setScreenMap(d.screens)
    }).catch(()=>{})
  }

  // Load screens from API on mount + poll every 10s (catches new BrightSign auto-registrations)
  useEffect(() => {
    loadScreens()
    const t = setInterval(loadScreens, 10_000)
    return () => clearInterval(t)
  }, [])
  const [layouts] = useLayouts()
  const { toast, Toast } = useSaveToast()
  const [serverUrl, setServerUrl] = useState('http://192.168.1.60:3001')
  const [expanded, setExpanded] = useState<string|null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editToken, setEditToken] = useState<string|null>(null)
  const [deleteToken, setDeleteToken] = useState<string|null>(null)

  const screens = Object.entries(screenMap).map(([token, cfg]) => ({ token, ...cfg }))

  // Sync layouts to server so BrightSign can read them
  const syncLayouts = async () => {
    try {
      const layouts = JSON.parse(localStorage.getItem('ds_layouts') ?? '[]')
      if (layouts.length > 0) {
        await fetch('/api/layouts-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ layouts })
        })
      }
    } catch {}
  }

  const saveScreen = async (token: string, cfg: any) => {
    // Sync layouts first so BrightSign can read them immediately
    await syncLayouts()
    // Save screen to server API
    await fetch('/api/screens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...cfg, customToken: token })
    })
    setScreenMap(p => ({ ...p, [token]: cfg }))
    toast(`บันทึกจอ "${cfg.playerName}" สำเร็จ`)
  }

  const deleteScreen = async (token: string) => {
    await fetch('/api/screens', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    })
    setScreenMap(p => { const next = { ...p }; delete next[token]; return next })
    setDeleteToken(null)
    if (expanded === token) setExpanded(null)
  }

  const assignLayout = async (token: string, layoutId: string) => {
    // Sync layouts to server first
    await syncLayouts()
    await fetch('/api/screens', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, layoutId })
    })
    setScreenMap(p => ({ ...p, [token]: { ...p[token], layoutId } }))
  }

  return (
    <AppLayout>
      <TopBar title="จัดการจอแสดงผล (SD card)" subtitle="กำหนด token และ layout ให้แต่ละ BrightSign">
        <button onClick={()=>setShowAdd(true)} className="btn btn-primary btn-sm gap-1.5"><Plus className="w-3.5 h-3.5"/>เพิ่มจอใหม่</button>
      </TopBar>

      <div className="p-7 space-y-5">
        {/* Server URL */}
        <div className="card p-4 flex items-center gap-3 flex-wrap">
          <Link2 className="w-4 h-4 text-neutral-400 flex-shrink-0"/>
          <span className="text-sm text-neutral-600 font-medium">Server URL:</span>
          <input value={serverUrl} onChange={e=>setServerUrl(e.target.value)} className="input flex-1 min-w-[220px] text-sm py-1.5" placeholder="http://192.168.1.60:3001"/>
          <span className="text-xs text-neutral-400 bg-neutral-100 px-3 py-1.5 rounded-lg font-mono truncate">{serverUrl}/player?token=…</span>
        </div>

        {/* Screens */}
        {screens.length === 0 ? (
          <div className="card p-16 flex flex-col items-center gap-3 text-neutral-400">
            <Tv2 className="w-12 h-12 opacity-30"/>
            <p className="text-sm">ยังไม่มีจอแสดงผล</p>
            <button onClick={()=>setShowAdd(true)} className="btn btn-secondary btn-sm gap-1.5"><Plus className="w-3.5 h-3.5"/>เพิ่มจอแรก</button>
          </div>
        ) : (
          <div className="space-y-3">
            {screens.map(sc => {
              const layout = layouts.find(l=>l.id===sc.layoutId)
              const isOpen = expanded === sc.token
              const indexHtml = makeIndexHtml(sc.token, serverUrl)
              const displayUrl = `${serverUrl}/display?screen=${sc.screenId}`

              return (
                <div key={sc.token} className={`card overflow-hidden ${isOpen?'ring-2 ring-primary-300':''}`}>
                  {/* Header */}
                  <div className="px-5 py-4 flex items-center gap-3 cursor-pointer hover:bg-neutral-50 transition-colors" onClick={()=>setExpanded(isOpen?null:sc.token)}>
                    <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                      <Monitor className="w-4 h-4 text-primary-600"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-neutral-900">{sc.playerName}</span>
                        {sc.location && <span className="badge bg-neutral-100 text-neutral-500">{sc.location}</span>}
                        {sc.playerIp && <span className="badge bg-blue-50 text-blue-600 font-mono text-xs">{sc.playerIp}</span>}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-neutral-500">{layout?`📺 ${layout.name}`:<span className="text-amber-500">ยังไม่กำหนด Layout</span>}</span>
                        <span className="font-mono text-xs text-neutral-300">{sc.token}</span>
                      </div>
                    </div>
                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0" onClick={e=>e.stopPropagation()}>
                      <a href={`/display?screen=${sc.screenId}`} target="_blank" rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm gap-1"><Eye className="w-3.5 h-3.5"/>ดูหน้าจอ</a>
                      <button onClick={()=>{ dl('index.html',indexHtml); setTimeout(()=>dl('autorun.brs',AUTORUN),300) }}
                        className="btn btn-secondary btn-sm gap-1"><Download className="w-3.5 h-3.5"/>SD card</button>
                      <button onClick={()=>setEditToken(sc.token)}
                        className="w-8 h-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center transition-colors">
                        <Edit2 className="w-4 h-4 text-neutral-500"/>
                      </button>
                      <button onClick={()=>setDeleteToken(sc.token)}
                        className="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center transition-colors">
                        <Trash2 className="w-4 h-4 text-red-400"/>
                      </button>
                    </div>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-neutral-400"/> : <ChevronDown className="w-4 h-4 text-neutral-400"/>}
                  </div>

                  {/* Expanded */}
                  {isOpen && (
                    <div className="border-t border-neutral-100 bg-neutral-50 animate-in">
                      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Left */}
                        <div className="space-y-4">
                          <div>
                            <label className="label text-xs">กำหนด Layout</label>
                            <select value={sc.layoutId} onChange={e=>assignLayout(sc.token,e.target.value)} className="input text-sm">
                              <option value="">— เลือก Layout —</option>
                              {layouts.map(l=><option key={l.id} value={l.id}>{l.name} ({l.zones.length} โซน)</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="label text-xs">Display URL (คงที่ตลอด)</label>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-xs bg-white border border-neutral-200 rounded-lg px-3 py-2 text-primary-700 truncate">{displayUrl}</code>
                              <CopyBtn text={displayUrl}/>
                            </div>
                            <p className="text-xs text-neutral-400 mt-1">ไม่เปลี่ยน — เปลี่ยน Layout ได้จาก dropdown ด้านบน</p>
                          </div>
                          <div>
                            <label className="label text-xs">Token</label>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-xs bg-white border border-neutral-200 rounded-lg px-3 py-2 text-neutral-600 font-mono">{sc.token}</code>
                              <CopyBtn text={sc.token}/>
                            </div>
                          </div>
                        </div>
                        {/* Right: files */}
                        <div className="space-y-3">
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="label text-xs mb-0">index.html (ใส่ใน SD card)</label>
                              <div className="flex gap-1">
                                <CopyBtn text={indexHtml}/>
                                <button onClick={()=>dl('index.html',indexHtml)} className="w-6 h-6 rounded flex items-center justify-center hover:bg-neutral-100"><Download className="w-3 h-3 text-neutral-400"/></button>
                              </div>
                            </div>
                            <pre className="text-xs bg-neutral-900 text-green-400 rounded-xl p-3 overflow-x-auto font-mono leading-relaxed">{indexHtml}</pre>
                          </div>
                          <button onClick={()=>{ dl('index.html',indexHtml); setTimeout(()=>dl('autorun.brs',AUTORUN),300) }}
                            className="w-full btn btn-primary btn-sm justify-center gap-2">
                            <Download className="w-3.5 h-3.5"/>ดาวน์โหลด index.html + autorun.brs
                          </button>
                        </div>
                      </div>
                      {/* Flow */}
                      <div className="px-5 pb-4">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-400 bg-white border border-neutral-100 rounded-xl px-4 py-2.5 overflow-x-auto whitespace-nowrap">
                          <span className="bg-neutral-100 rounded px-2 py-0.5 font-medium">SD card บูต</span>
                          <span>→</span><span className="font-mono">autorun.brs</span>
                          <span>→</span><span className="font-mono">index.html</span>
                          <span>→</span><span className="bg-blue-50 text-blue-700 rounded px-2 py-0.5 font-mono">/player?token={sc.token.slice(0,16)}…</span>
                          <span>→</span><span className="bg-green-50 text-green-700 rounded px-2 py-0.5 font-mono">/display?screen=…</span>
                          <span>→</span><span className="bg-primary-50 text-primary-700 rounded px-2 py-0.5 font-medium">{layout?.name??'ยังไม่กำหนด'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Info */}
        <div className="card p-4 border-l-4 border-l-blue-400 bg-blue-50">
          <p className="text-sm font-semibold text-blue-800 mb-2">วิธีใช้งาน SD card</p>
          <ol className="text-xs text-blue-700 space-y-1 list-decimal list-inside">
            <li>คลิก "ดาวน์โหลด index.html + autorun.brs" ของจอที่ต้องการ</li>
            <li>คัดลอกทั้ง 2 ไฟล์ไปที่ root ของ SD card</li>
            <li>เสียบ SD card เข้า BrightSign แล้วรีบูต</li>
            <li>BrightSign จะเปิด Chromium → redirect ไปยัง URL ของจอนั้นอัตโนมัติ</li>
            <li>หลังจากนี้ <strong>เปลี่ยน Layout ได้จาก dropdown</strong> โดยไม่ต้องแตะ SD card</li>
          </ol>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && <ScreenModal onSave={saveScreen} onClose={()=>setShowAdd(false)}/>}

      {/* Edit Modal */}
      {editToken && (
        <ScreenModal
          initial={{ token: editToken, ...screenMap[editToken] }}
          token={editToken}
          onSave={saveScreen}
          onClose={()=>setEditToken(null)}
        />
      )}

      {/* Delete confirm */}
      {deleteToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}} onClick={()=>setDeleteToken(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e=>e.stopPropagation()}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 className="w-6 h-6 text-red-500"/></div>
            <h3 className="text-base font-semibold text-center mb-1">ลบจอนี้?</h3>
            <p className="text-sm text-neutral-500 text-center mb-5">{screenMap[deleteToken]?.playerName}</p>
            <div className="flex gap-3">
              <button onClick={()=>setDeleteToken(null)} className="flex-1 btn btn-secondary justify-center">ยกเลิก</button>
              <button onClick={()=>deleteScreen(deleteToken)} className="flex-1 btn btn-danger justify-center">ลบ</button>
            </div>
          </div>
        </div>
      )}
      {Toast}
    </AppLayout>
  )
}
