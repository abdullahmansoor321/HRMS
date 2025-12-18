import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'

/**
 * Increment time string (HH:MM:SS) by one second
 */
function incrementTimeString(time: string): string {
  const [h, m, s] = time.split(':').map(Number)
  let newS = s + 1
  let newM = m
  let newH = h
  
  if (newS >= 60) {
    newS = 0
    newM++
  }
  if (newM >= 60) {
    newM = 0
    newH++
  }
  if (newH >= 24) {
    newH = 0
  }
  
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
 * Increments locally every second using string manipulation (no Date parsing).
 */
export function useServerTime() {
  const { profile } = useAuth()
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('00:00:00')
  const [mounted, setMounted] = useState(false)

  // Initialize with server time when profile loads
  useEffect(() => {
    if (profile?.serverTime) {
      setCurrentTimeStr(profile.serverTime)
    }
    setMounted(true)
  }, [profile?.serverTime])

  // Increment time every second using string manipulation
  useEffect(() => {
    if (!mounted) return
    const timer = setInterval(() => {
      setCurrentTimeStr(prev => incrementTimeString(prev))
    }, 1000)
    return () => clearInterval(timer)
  }, [mounted])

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
