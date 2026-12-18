export const ATTENDANCE_TIME_ZONE = 'Asia/Karachi'

const dayFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: ATTENDANCE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
})
const dateLabelFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: ATTENDANCE_TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
})
const clockFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: ATTENDANCE_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const shortDateFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: ATTENDANCE_TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric',
})

export function attendanceDay(timestamp: number) {
    return dayFormat.format(timestamp)
}

export function attendanceDateLabel(day: string) {
    return dateLabelFormat.format(Date.parse(`${day}T00:00:00+05:00`))
}

export function attendanceTime(timestamp: number) {
    return clockFormat.format(timestamp)
}

export function attendanceShortDate(day: string) {
    return shortDateFormat.format(Date.parse(`${day}T00:00:00+05:00`))
}

export function isAttendanceDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
    const midnight = Date.parse(`${value}T00:00:00+05:00`)
    return Number.isFinite(midnight) && attendanceDay(midnight) === value
}

export function shiftAttendanceDay(day: string, days: number) {
    return attendanceDay(Date.parse(`${day}T00:00:00+05:00`) + days * 86_400_000)
}

// Calendar controls expect a local Date representing the displayed date, independent of PKT offset.
export function attendancePickerDate(day: string) {
    return new Date(`${day}T00:00:00`)
}

export function nextAttendanceDay(day: string) {
    return shiftAttendanceDay(day, 1)
}

export function attendanceDayBounds(day: string) {
    if (!isAttendanceDate(day)) throw new RangeError('Attendance day must be a valid PKT date.')

    return {
        start: new Date(`${day}T00:00:00+05:00`).toISOString(),
        end: new Date(`${nextAttendanceDay(day)}T00:00:00+05:00`).toISOString(),
    }
}

// Postgres AttendanceEvents.event_timestamp is `timestamp without time zone` storing PKT wall-clock time.
export function attendanceWallClockBounds(day: string) {
    if (!isAttendanceDate(day)) throw new RangeError('Attendance day must be a valid PKT date.')

    return {
        start: `${day}T00:00:00`,
        end: `${nextAttendanceDay(day)}T00:00:00`,
    }
}

export function attendanceInstant(timestamp: string) {
    const iso = timestamp.replace(' ', 'T')
    return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}+05:00`)
}

export function recordedAttendanceTime(timestamp: string) {
    const instant = attendanceInstant(timestamp)
    return Number.isFinite(instant) ? attendanceTime(instant) : '—'
}

export function formatDuration(hours?: number | null) {
    if (typeof hours !== 'number' || !Number.isFinite(hours)) return '—'
    const minutes = Math.round(hours * 60)
    if (minutes <= 0) return '0h'
    const wholeHours = Math.trunc(minutes / 60)
    const remainder = minutes % 60
    if (!wholeHours) return remainder + 'm'
    return remainder ? wholeHours + 'h ' + remainder + 'm' : wholeHours + 'h'
}
