import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { attendanceDay, attendanceTime } from '@/lib/attendance-day'

export function useAttendanceClock() {
    const { profile, serverTimeAnchor } = useAuth()
    const serverTime = profile?.serverTimeISO
    const anchorTime = serverTimeAnchor?.perfNow
    const [instant, setInstant] = useState<number | null>(null)

    useEffect(() => {
        const serverInstant = serverTime ? Date.parse(serverTime) : NaN
        const hasServerTime = Number.isFinite(serverInstant)
        const start = hasServerTime ? serverInstant : Date.now()
        const since = (hasServerTime ? anchorTime : undefined) ?? performance.now()
        const update = () => {
            const elapsed = Math.max(0, performance.now() - since)
            setInstant(Math.floor((start + elapsed) / 60_000) * 60_000)
        }
        const frame = requestAnimationFrame(update)
        const timer = window.setInterval(update, 1000)

        return () => {
            cancelAnimationFrame(frame)
            window.clearInterval(timer)
        }
    }, [serverTime, anchorTime])

    return {
        day: instant === null ? undefined : attendanceDay(instant),
        time: instant === null ? '—' : attendanceTime(instant),
    }
}
