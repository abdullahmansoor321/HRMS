import { isAttendanceDate, shiftAttendanceDay } from '@/lib/attendance-day'

export interface DateRange {
    from: string
    to: string
}

function currentWeek(today: string): DateRange {
    const [year, month, day] = today.split('-').map(Number)
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
    const daysSinceMonday = (weekday + 6) % 7
    return { from: shiftAttendanceDay(today, -daysSinceMonday), to: today }
}

export function parseReportRange(params: URLSearchParams, today: string): DateRange | null {
    if (!isAttendanceDate(today)) return null

    const fromValues = params.getAll('from')
    const toValues = params.getAll('to')
    if (!fromValues.length && !toValues.length) return currentWeek(today)
    if (fromValues.length !== 1 || toValues.length !== 1) return null

    const [from] = fromValues
    const [to] = toValues
    if (!isAttendanceDate(from) || !isAttendanceDate(to) || from > to || to > today) return null

    return { from, to }
}

export function serializeReportRange(range: DateRange, employeeId?: number): string {
    if (!isAttendanceDate(range.from) || !isAttendanceDate(range.to) || range.from > range.to) {
        throw new RangeError('Report dates must be valid and ordered.')
    }

    if (employeeId !== undefined && (!Number.isSafeInteger(employeeId) || employeeId < 1)) {
        throw new RangeError('Employee ID must be a positive integer.')
    }

    const params = new URLSearchParams({ from: range.from, to: range.to })
    if (employeeId !== undefined) params.set('employee', String(employeeId))
    return params.toString()
}
