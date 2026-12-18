'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useMyRequests } from '@/hooks/useMyRequests'
import { attendanceInstant } from '@/lib/attendance-day'

const updateEvent = 'hrms:requests-reviewed'

function subscribe(callback: () => void) {
    window.addEventListener('storage', callback)
    window.addEventListener(updateEvent, callback)
    return () => {
        window.removeEventListener('storage', callback)
        window.removeEventListener(updateEvent, callback)
    }
}

function serverSnapshot() {
    return 0
}

export function usePersonalRequestCue(markSeen = false) {
    const { profile } = useAuth()
    const { requests } = useMyRequests()
    const key = profile?.employee_id ? 'hrms_requests_seen:' + profile.employee_id : null
    const snapshot = useCallback(() => {
        if (!key) return 0
        try {
            return Number(window.localStorage.getItem(key)) || 0
        } catch {
            return 0
        }
    }, [key])
    const seen = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
    const reviewed = (requests ?? []).filter(request => request.status !== 'PENDING' && request.reviewed_at)
        .map(request => attendanceInstant(request.reviewed_at ?? ''))
        .filter(stamp => stamp > seen)
    const newest = reviewed.reduce((last, stamp) => Math.max(last, stamp), 0)

    useEffect(() => {
        if (!markSeen || !key || !newest || newest <= snapshot()) return
        try {
            window.localStorage.setItem(key, String(newest))
            window.dispatchEvent(new Event(updateEvent))
        } catch {
            // The status remains readable when browser storage is unavailable.
        }
    }, [markSeen, key, newest, snapshot])

    return reviewed.length
}
