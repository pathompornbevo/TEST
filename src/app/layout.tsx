import type { Metadata } from 'next'
import './globals.css'
import StoreInit from '@/components/layout/StoreInit'
export const metadata: Metadata = {
  title: 'Digital Signage CMS',
  description: 'ระบบบริหารจัดการป้ายประชาสัมพันธ์ดิจิทัล',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="bg-neutral-50 text-neutral-900 antialiased"><StoreInit />{children}</body>
    </html>
  )
}
