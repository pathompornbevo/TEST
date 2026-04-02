# Digital Signage CMS

ระบบบริหารจัดการป้ายดิจิทัลแบบครบวงจร สำหรับหน่วยงานภาครัฐและองค์กร  
รองรับ BrightSign Media Player และกล้อง NX Witness CCTV

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## สารบัญ

- [ภาพรวม](#ภาพรวม)
- [เริ่มต้นใช้งาน](#เริ่มต้นใช้งาน)
- [โครงสร้างโปรเจกต์](#โครงสร้างโปรเจกต์)
- [Flow การทำงาน](#flow-การทำงาน)
- [ฟีเจอร์หลัก](#ฟีเจอร์หลัก)
- [การตั้งค่า NX Witness](#การตั้งค่า-nx-witness)
- [BrightSign API](#brightsign-api)
- [บทบาทผู้ใช้](#บทบาทผู้ใช้)
- [Production](#production)

---

## ภาพรวม

```
อัปโหลดสื่อ → ออกแบบ Layout → กำหนดตาราง → ส่งไปจอ → ติดตามสถานะ
```

| ฟีเจอร์ | รายละเอียด |
|---------|-----------|
| 🎬 คลังสื่อ | วิดีโอ, รูปภาพ, เอกสาร, HTML5, 3D |
| 🖼 Layout Designer | Drag-and-drop, Zone หลายแบบ |
| 📅 ตารางเวลา | กำหนดล่วงหน้า, ทำซ้ำรายวัน/สัปดาห์ |
| 📡 จัดการจอ | BrightSign ผ่าน SD card token |
| 📷 กล้อง CCTV | NX Witness stream proxy |
| 📊 รายงาน | สถิติการแสดงผล, ส่งออก CSV/PDF |

---

## เริ่มต้นใช้งาน

### ข้อกำหนด

- Node.js 18+
- npm 9+

### ติดตั้ง

```bash
# 1. Clone และติดตั้ง dependencies
git clone https://github.com/your-org/ds-cms.git
cd ds-cms
npm install

# 2. ตั้งค่า environment
cp .env.example .env
```

แก้ไขค่าใน `.env`:

```env
# URL ของเซิร์ฟเวอร์
SITE_URL=http://localhost:3001

# NX Witness (กล้อง CCTV)
NX_HOST=192.168.1.50
NX_PORT=7001
NX_USERNAME=admin
NX_PASSWORD=your-password
```

```bash
# 3. รัน development server (port 3001)
npm run dev

# 4. เปิดเบราว์เซอร์
open http://localhost:3001
```

---

## โครงสร้างโปรเจกต์

```
ds-cms/
├── src/
│   ├── app/
│   │   ├── dashboard/          # แดชบอร์ดภาพรวม real-time
│   │   ├── media/              # คลังสื่อ — อัปโหลด/จัดการ
│   │   ├── playlist/           # จัดการ Playlist
│   │   ├── schedule/           # ตารางเวลาแสดงผล
│   │   ├── layout-designer/    # ออกแบบ Layout + Zone
│   │   ├── screens/            # จัดการจอ / SD card tokens
│   │   ├── cameras/            # มอนิเตอร์กล้อง CCTV
│   │   ├── reports/            # รายงานและสถิติ
│   │   ├── settings/           # ตั้งค่าระบบ
│   │   ├── login/              # หน้าเข้าสู่ระบบ
│   │   ├── player/             # รับ token → redirect
│   │   ├── display/            # หน้าจอเต็มสำหรับ BrightSign
│   │   └── api/
│   │       ├── auth/           # Login / Logout
│   │       ├── layouts/        # CRUD + publish
│   │       ├── screens/        # จัดการ token
│   │       ├── media/          # อัปโหลด / sync
│   │       ├── nx/             # กล้อง + stream proxy
│   │       └── players/        # BrightSign control
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppLayout.tsx   # Layout wrapper หลัก
│   │   │   ├── Sidebar.tsx     # เมนูซ้าย + i18n
│   │   │   └── StoreInit.tsx   # เริ่มต้น store
│   │   └── ui/                 # Shared UI components
│   ├── lib/
│   │   ├── i18n.ts             # ระบบแปลภาษา (th/en)
│   │   ├── store.ts            # Global state
│   │   ├── useStore.ts         # Custom hooks
│   │   ├── utils.ts            # Helper functions
│   │   └── nxSession.ts        # NX Witness session
│   └── types/
│       └── index.ts            # TypeScript types
│
├── SD_CARD/
│   ├── autorun.brs             # BrightSign autorun script
│   └── index.html              # Template (ระบุ IP + token)
│
├── public/uploads/             # ไฟล์สื่อที่อัปโหลด
├── .env.example
├── next.config.js
├── tailwind.config.ts
└── tsconfig.json
```

---

## Flow การทำงาน

### BrightSign Display Flow

```
SD card บูต
  └─► autorun.brs เปิด Chromium
        └─► index.html (มี IP + token)
              └─► GET /player?token=bs-xxxx
                    └─► redirect → /display?screen=xxxx
                          └─► แสดง Layout ที่กำหนดใน CMS
                                └─► Poll ทุก 30s
                                      └─► Layout เปลี่ยนได้จาก CMS
                                            โดยไม่ต้องแตะ SD card
```

### การส่ง Layout ไปจอ

```
CMS กด "เผยแพร่"
  └─► เลือกจอเป้าหมาย
        └─► อัปเดต layoutId ใน /api/screens/:token
              └─► BrightSign poll รับ Layout ใหม่
                    └─► แสดงผลทันที (~30 วินาที)
```

---

## ฟีเจอร์หลัก

### คลังสื่อ

- อัปโหลดได้หลายไฟล์พร้อมกัน (drag & drop)
- จัดหมวดหมู่และ Tags
- กรองตามประเภท ค้นหาตามชื่อ/tag
- รองรับ: `.mp4` `.mov` `.jpg` `.png` `.gif` `.webp` `.mp3` `.pdf` `.docx` `.glb` `.html`

### Layout Designer

- เลือก Preset: 1×1, 2×1, 1×2, 2×2, 3×3, 4×4, 1+3, 1+5
- ลากโซนเพื่อย้าย / ลากมุมขวาล่างเพื่อ resize
- กำหนดเนื้อหาต่อโซน: สื่อ / Playlist / กล้อง CCTV / URL / Stream
- Preview ก่อนเผยแพร่

### จัดการจอ (SD card)

```
1. เปิด "จัดการจอ" → กด "+ เพิ่มจอใหม่"
2. ใส่ชื่อจอและ IP BrightSign
3. ดาวน์โหลด index.html + autorun.brs
4. คัดลอก 2 ไฟล์ไปที่ root ของ SD card
5. เสียบ SD card เข้า BrightSign แล้วบูต
6. ครั้งต่อไปเปลี่ยน Layout ได้จาก CMS เลย
```

---

## การตั้งค่า NX Witness

```env
NX_HOST=192.168.1.50
NX_PORT=7001
NX_USERNAME=admin
NX_PASSWORD=your-password
```

ตรวจสอบการเชื่อมต่อได้ที่ **ตั้งค่า → NX กล้อง CCTV**

**API Routes ที่ระบบใช้:**

```
GET  /api/nx/cameras                รายการกล้องทั้งหมด
GET  /api/nx/stream/{id}/hls        HLS stream
GET  /api/nx/stream/{id}/snapshot   ภาพนิ่ง
```

> Proxy จัดการ CORS และ session token อัตโนมัติ

---

## BrightSign API

เปิดใช้ **Device Web Server** ในการตั้งค่าของ BrightSign ทุกเครื่อง

ระบบส่งคำสั่งผ่าน Local Web API:

```
POST http://{brightsign-ip}:8080/api/v1/control/url     เปิด URL
POST http://{brightsign-ip}:8080/api/v1/control/play    เล่น
POST http://{brightsign-ip}:8080/api/v1/control/reboot  รีบูต
```

---

## บทบาทผู้ใช้

| บทบาท | สิทธิ์ |
|-------|--------|
| **Admin** | เข้าถึงทุกฟังก์ชัน ตั้งค่าระบบ จัดการผู้ใช้ |
| **Content Manager** | จัดการสื่อ Layout และตารางเวลา |
| **Scheduler** | กำหนดตารางเวลาเท่านั้น |
| **Viewer** | ดูรายงานอย่างเดียว |

---

## Production

### Build

```bash
npm run build
npm start
```

### PM2

```bash
pm2 start npm --name "ds-cms" -- start
pm2 save
pm2 startup
```

### Nginx

```nginx
server {
    listen 80;
    server_name your-domain.com;

    client_max_body_size 500M;  # สำหรับอัปโหลดไฟล์ใหญ่

    location / {
        proxy_pass         http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```