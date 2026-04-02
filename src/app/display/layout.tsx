import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Display' }

export default function DisplayLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Inline style to override body for display pages */}
      <style>{`
        body { background: #000 !important; overflow: hidden !important; margin: 0 !important; }
      `}</style>
      {children}
    </>
  )
}
