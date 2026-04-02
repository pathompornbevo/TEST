export type Lang = 'th' | 'en'

export const LANGUAGES: { code: Lang; label: string; flag: string }[] = [
  { code: 'th', label: 'ภาษาไทย', flag: '🇹🇭' },
  { code: 'en', label: 'English',  flag: '🇬🇧' },
]

export const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  th: {
    nav_menu:       'เมนู',
    nav_system:     'ระบบ',
    nav_dashboard:  'แดชบอร์ด',
    nav_media:      'คลังสื่อ',
    nav_playlist:   'รายการแสดงผล',
    nav_schedule:   'ตารางเวลา',
    nav_layout:     'Layout Designer',
    nav_screens:    'จัดการจอ / SD card',
    nav_cameras:    'มอนิเตอร์กล้อง CCTV',
    nav_reports:    'รายงาน',
    nav_settings:   'ตั้งค่า',
    nav_logout:     'ออกจากระบบ',
  },
  en: {
    nav_menu:       'Menu',
    nav_system:     'System',
    nav_dashboard:  'Dashboard',
    nav_media:      'Media Library',
    nav_playlist:   'Playlists',
    nav_schedule:   'Schedule',
    nav_layout:     'Layout Designer',
    nav_screens:    'Screens / SD Card',
    nav_cameras:    'CCTV Monitor',
    nav_reports:    'Reports',
    nav_settings:   'Settings',
    nav_logout:     'Log Out',
  },
}

export function t(lang: Lang, key: string): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS['th'][key] ?? key
}

export function getLang(): Lang {
  if (typeof window === 'undefined') return 'th'
  return (localStorage.getItem('ds_lang') as Lang) ?? 'th'
}

export function setLang(lang: Lang) {
  localStorage.setItem('ds_lang', lang)
  window.location.reload()
}