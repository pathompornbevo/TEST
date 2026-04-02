import { NextResponse } from 'next/server'
import { LAYOUTS } from '@/lib/data'

export async function GET() {
  return NextResponse.json({ layouts: LAYOUTS, total: LAYOUTS.length })
}

export async function POST(req: Request) {
  const body = await req.json()
  const newLayout = { ...body, id: `layout-${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'draft' }
  console.log('[Audit] Layout create:', newLayout.name)
  return NextResponse.json({ success: true, layout: newLayout })
}
