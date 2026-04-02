import { NextResponse } from 'next/server'
import { getNXSession, setNXSession } from '@/lib/nxSession'

export async function GET() {
  const session = getNXSession()
  // Return config (without password for security, but client needs it for snapshot URL)
  return NextResponse.json({
    host:     session.host     || '',
    port:     session.port     || '7001',
    username: session.username || 'admin',
    password: session.password || '', // needed for snapshot auth
  })
}

export async function POST(req: Request) {
  const { host, port, username, password } = await req.json()
  setNXSession({ host, port, username, password, token: undefined })
  return NextResponse.json({ success: true })
}
