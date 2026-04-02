'use client'
import { useState, useEffect, useCallback } from 'react'
import type { MediaFile, Playlist, DisplayLayout, NXCamera } from '@/types'
import type { ScreenConfig } from './data'
import {
  initStore,
  getMedia,     setMedia,
  getPlaylists, setPlaylists,
  getLayouts,   setLayouts,
  getCameras,   setCameras,
  getScreens,   setScreens,
  getSchedules, setScheduleStore,
  getNXConfig,  setNXConfig,
  type NXConfig,
} from './store'
import type { Schedule } from '@/types'

/**
 * usePersist — hook ที่ sync กับ localStorage อย่างถูกต้อง
 * - initStore() ทำครั้งเดียวต่อ session (ใส่ default data ถ้ายังไม่มี)
 * - ทุก set() → เขียน localStorage ทันที
 * - ทุก mount → อ่านจาก localStorage (ไม่ใช่ default)
 */
function usePersist<T>(
  getter: () => T,
  setter: (v: T) => void,
  _key: string,
): [T, (v: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState<T | null>(null)

  useEffect(() => {
    initStore()             // init default data only first time ever
    setState(getter())      // read from localStorage
  }, [])                   // run once on mount

  const update = useCallback((valOrFn: T | ((prev: T) => T)) => {
    setState(prev => {
      const current = prev ?? getter()
      const next = typeof valOrFn === 'function'
        ? (valOrFn as (p: T) => T)(current)
        : valOrFn
      setter(next)          // write to localStorage immediately
      return next
    })
  }, [getter, setter])

  // While loading, return current localStorage value (not empty)
  return [state ?? getter(), update]
}

export function useMedia()     { return usePersist<MediaFile[]>(getMedia, setMedia, 'm') }
export function usePlaylists() { return usePersist<Playlist[]>(getPlaylists, setPlaylists, 'p') }
export function useLayouts()   { return usePersist<DisplayLayout[]>(getLayouts, setLayouts, 'l') }
export function useCameras()   { return usePersist<NXCamera[]>(getCameras, setCameras, 'c') }
export function useScreens()   { return usePersist<Record<string,ScreenConfig>>(getScreens, setScreens, 's') }
export function useSchedules() { return usePersist<Schedule[]>(getSchedules, setScheduleStore, 'sc') }
export function useNXConfig()  { return usePersist<NXConfig>(getNXConfig, setNXConfig, 'nx') }
