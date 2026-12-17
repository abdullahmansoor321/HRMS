import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState, useCallback } from 'react'

/**
 * Add seconds to a time string (HH:MM:SS)
 */
function addSecondsToTimeString(time: string, secondsToAdd: number): string {
  const [h, m, s] = time.split(':').map(Number)

  // Convert to total seconds, add elapsed, then convert back
  let totalSeconds = h * 3600 + m * 60 + s + Math.floor(secondsToAdd)

  // Handle day wraparound
  totalSeconds = ((totalSeconds % 86400) + 86400) % 86400

  const newH = Math.floor(totalSeconds / 3600)
  const newM = Math.floor((totalSeconds % 3600) / 60)
  const newS = totalSeconds % 60

  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}:${String(newS).padStart(2, '0')}`
}

/**
 * Format time string (HH:MM:SS) to 12-hour format (hh:mm:ss AM/PM)
 */
function formatTo12Hour(time: string): string {
  const [h, m, s] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} ${period}`
}

/**
 * Format time string (HH:MM:SS) to short 12-hour format (hh:mm AM/PM)
 */
function formatTo12HourShort(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`
}

/**
 * Extract and format time from ISO timestamp string (YYYY-MM-DDTHH:MM:SS or YYYY-MM-DD HH:MM:SS)
 * Returns 12-hour format (hh:mm AM/PM)
 */
export function formatTimestamp(timestamp: string | null | undefined): string {
  if (!timestamp) return '-'
  // Extract time portion: handle both "T" separator and space separator
  const timePart = timestamp.includes('T')
    ? timestamp.split('T')[1]?.substring(0, 8)
    : timestamp.split(' ')[1]?.substring(0, 8)
  if (!timePart) return '-'
  return formatTo12HourShort(timePart)
}

/**
 * Extract date from ISO timestamp string (YYYY-MM-DD)
 */
export function extractDate(timestamp: string | null | undefined): string {
  if (!timestamp) return '-'
  return timestamp.substring(0, 10)
}

/**
 * Format date string (YYYY-MM-DD) to readable format (DD MMM YYYY)
 */
export function formatDateString(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const [year, month, day] = dateStr.split('-')
  if (!year || !month || !day) return dateStr
  return `${parseInt(day)} ${months[parseInt(month) - 1]} ${year}`
}

/**
 * Format date string (YYYY-MM-DD) to short format (DD-MMM)
 */
export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const [, month, day] = dateStr.split('-')
  if (!month || !day) return dateStr
  return `${parseInt(day)}-${months[parseInt(month) - 1]}`
}

/**
 * Hook to get the current time from server (via auth-me response).
 * Uses performance.now() as a monotonic timer to calculate elapsed time.
 * This approach:
 * - Does NOT use client's system clock (Date.now) - can't be manipulated
 * - Does NOT require extra API calls
 * - Accurately tracks time even when tab is backgrounded
 * - Uses anchor from AuthContext so time persists across component mounts
 */
export function useServerTime() {
  const { profile, serverTimeAnchor } = useAuth()
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('00:00:00')
  const [mounted, setMounted] = useState(false)

  // Calculate current time based on elapsed time since anchor
  const calculateCurrentTime = useCallback((): string => {
    if (!serverTimeAnchor) return '00:00:00'

    const elapsedMs = performance.now() - serverTimeAnchor.perfNow
    const elapsedSeconds = elapsedMs / 1000

    return addSecondsToTimeString(serverTimeAnchor.serverTime, elapsedSeconds)
  }, [serverTimeAnchor])

  // Initialize time when anchor is available
  useEffect(() => {
    if (serverTimeAnchor) {
      setCurrentTimeStr(calculateCurrentTime())
    }
    setMounted(true)
  }, [serverTimeAnchor, calculateCurrentTime])

  // Update display every second using the calculated time
  useEffect(() => {
    if (!mounted || !serverTimeAnchor) return

    const timer = setInterval(() => {
      setCurrentTimeStr(calculateCurrentTime())
    }, 1000)

    return () => clearInterval(timer)
  }, [mounted, serverTimeAnchor, calculateCurrentTime])

  return {
    // Raw 24-hour format from server (HH:MM:SS)
    currentTime24: currentTimeStr,
    // Formatted 12-hour format (hh:mm:ss AM/PM)
    currentTime12: formatTo12Hour(currentTimeStr),
    // Short 12-hour format (hh:mm AM/PM)
    currentTimeShort: formatTo12HourShort(currentTimeStr),
    mounted,
    // Date string from server (YYYY-MM-DD)
    serverDate: profile?.serverDate || '',
    // Time string from server (HH:MM:SS) - initial value, use currentTime24 for ticking
    serverTime: profile?.serverTime || '',
    // Full datetime string from server (YYYY-MM-DD HH:MM:SS)
    serverDateTime: profile?.serverDateTime || ''
  }
}
