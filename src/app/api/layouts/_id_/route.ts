import { NextResponse } from 'next/server'
import { LAYOUTS } from '@/lib/data'

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  const layout = LAYOUTS.find(l => l.id === id)
  if (!layout) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ layout })
}

export async function PUT(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  const body = await req.json()
  console.log('[Audit] Layout update:', id)
  return NextResponse.json({ success: true, layout: { ...body, id, updatedAt: new Date().toISOString() } })
}
