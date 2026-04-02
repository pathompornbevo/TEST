'use client'
import { useEffect } from 'react'
import { initStore } from '@/lib/store'

/** ใส่ใน root layout เพื่อ init localStorage แค่ครั้งแรก */
export default function StoreInit() {
  useEffect(() => { initStore() }, [])
  return null
}
