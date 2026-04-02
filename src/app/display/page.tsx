import DisplayClient from './DisplayClient'

/**
 * /display?screen=...
 * 
 * Supports two URL formats:
 * 1. /display?screen=layout-{layoutId}  — direct from Publish modal
 * 2. /display?screen={screenId}         — from SD card token flow
 * 
 * Data is loaded client-side from localStorage
 * (server doesn't have access to user's localStorage)
 */
export default function DisplayPage({ searchParams }: { searchParams: { screen?: string } }) {
  const screenId = searchParams.screen ?? ''
  return <DisplayClient screenId={screenId} playerName="" initialLayout={null} />
}
