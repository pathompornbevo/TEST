import { NextResponse } from 'next/server'

const ACCOUNTS = [
  { email:'admin',                password:'admin',       id:'u1', name:'นายสมชาย ใจดี',         role:'admin' },
  { email:'somchai@agency.go.th', password:'admin1234',   id:'u1', name:'นายสมชาย ใจดี',         role:'admin' },
  { email:'pimjai@agency.go.th',  password:'content1234', id:'u2', name:'นางสาวพิมพ์ใจ รักงาน', role:'content_manager' },
  { email:'wichai@agency.go.th',  password:'sched1234',   id:'u3', name:'นายวิชัย ตั้งใจ',       role:'scheduler' },
  { email:'suda@agency.go.th',    password:'view1234',    id:'u4', name:'นางสาวสุดา มานะ',       role:'viewer' },
]

export async function POST(req: Request) {
  const { email, password } = await req.json()

  const found = ACCOUNTS.find(
    a => a.email.toLowerCase() === String(email).toLowerCase().trim()
      && a.password === String(password)
  )

  if (!found) {
    return NextResponse.json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 })
  }

  const user = { id: found.id, name: found.name, email: found.email, role: found.role }
  const res  = NextResponse.json({ success: true, user })

  res.cookies.set({
    name: 'ds_auth',
    value: JSON.stringify(user),
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,  // 8 hours
    path: '/',
    secure: false,  // false for localhost (no HTTPS)
  })

  return res
}

export async function DELETE() {
  const res = NextResponse.json({ success: true })
  res.cookies.set({ name: 'ds_auth', value: '', maxAge: 0, path: '/' })
  return res
}

export async function GET() {
  return NextResponse.json({ message: 'Auth endpoint' })
}
