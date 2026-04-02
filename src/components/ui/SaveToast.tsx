'use client'
import { useState, useCallback } from 'react'
import { Check } from 'lucide-react'

export function useSaveToast() {
  const [msg, setMsg] = useState('')
  const [show, setShow] = useState(false)

  const toast = useCallback((message = 'บันทึกสำเร็จ') => {
    setMsg(message)
    setShow(true)
    setTimeout(() => setShow(false), 2500)
  }, [])

  const Toast = show ? (
    <div style={{position:'fixed',bottom:24,left:'50%',transform:'translateX(-50%)',zIndex:9999,
      background:'#1e3a8a',color:'#fff',padding:'10px 20px',borderRadius:12,
      display:'flex',alignItems:'center',gap:8,fontSize:14,fontWeight:500,
      boxShadow:'0 4px 16px rgba(0,0,0,0.2)'}}>
      <Check size={16}/>{msg}
    </div>
  ) : null

  return { toast, Toast }
}
