import type { AggregateSummaryResponse, DailySummaryResponse } from '@/types/api'

export type AggregateSummaryResult =
    | { state: 'available'; data: AggregateSummaryResponse }
    | { state: 'unavailable'; message: string }

export interface SummaryMetrics {
    summaryState: 'available' | 'unavailable'
    total_worked_hours: number | null
    total_required_hours: number | null
    total_violation_hours: number | null
    total_compensatory_hours: number | null
    net_violation_hours: number | null
    leave_days: number | null
    exception_days: number | null
}

const unavailable: AggregateSummaryResult = {
    state: 'unavailable',
    message: 'Summary data is unavailable.',
}

const summaryStatuses = new Set<string>([
    'OK',
    'VIOLATION',
    'NO_ATTENDANCE',
    'EXCEPTION_DAY',
    'LEAVE',
    'WEEKEND',
])

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isDailySummary(value: unknown): value is DailySummaryResponse {
    if (!isRecord(value)
        || typeof value.date !== 'string'
        || typeof value.employee_id !== 'number'
        || !Number.isInteger(value.employee_id)
        || !(typeof value.first_check_in === 'string' || value.first_check_in === null)
        || !(typeof value.last_check_out === 'string' || value.last_check_out === null)
        || !(typeof value.core_hours_window === 'string' || value.core_hours_window === null)
        || typeof value.status !== 'string'
        || !summaryStatuses.has(value.status)
        || !isNonNegativeNumber(value.worked_hours)
        || !isNonNegativeNumber(value.core_absence_hours)
        || !isNonNegativeNumber(value.penalty_hours)
        || !isNonNegativeNumber(value.base_required_hours)
        || !isNonNegativeNumber(value.effective_required_hours)
        || !isNonNegativeNumber(value.violation_hours)) {
        return false
    }

    if ('exception_type' in value
        && value.exception_type !== null
        && !['HOLIDAY', 'WEEKEND', 'OFF_DAY', 'HALF_DAY'].includes(String(value.exception_type))) {
        return false
    }

    if ('notes' in value && value.notes !== null && typeof value.notes !== 'string') return false
    if ('sessions' in value && (!Array.isArray(value.sessions) || !value.sessions.every(session =>
        isRecord(session)
        && typeof session.check_in === 'string'
        && (typeof session.check_out === 'string' || session.check_out === null)
        && isNonNegativeNumber(session.duration_hours)))) {
        return false
    }

    return true
}

function isAggregateSummary(value: unknown): value is AggregateSummaryResponse {
    return isRecord(value)
        && typeof value.employee_id === 'number'
        && Number.isInteger(value.employee_id)
        && typeof value.start_date === 'string'
        && typeof value.end_date === 'string'
        && isNonNegativeNumber(value.total_worked_hours)
        && isNonNegativeNumber(value.total_required_hours)
        && isNonNegativeNumber(value.total_violation_hours)
        && isNonNegativeNumber(value.total_compensatory_hours)
        && isNonNegativeNumber(value.net_violation_hours)
        && Array.isArray(value.days)
        && value.days.every(isDailySummary)
}

export function parseAggregateSummary(payload: unknown): AggregateSummaryResult {
    if (!isAggregateSummary(payload)) return unavailable

    return {
        state: 'available',
        data: payload,
    }
}

export function toSummaryMetrics(result: AggregateSummaryResult): SummaryMetrics {
    if (result.state === 'unavailable') {
        return {
            summaryState: 'unavailable',
            total_worked_hours: null,
            total_required_hours: null,
            total_violation_hours: null,
            total_compensatory_hours: null,
            net_violation_hours: null,
            leave_days: null,
            exception_days: null,
        }
    }

    return {
        summaryState: 'available',
        total_worked_hours: result.data.total_worked_hours,
        total_required_hours: result.data.total_required_hours,
        total_violation_hours: result.data.total_violation_hours,
        total_compensatory_hours: result.data.total_compensatory_hours,
        net_violation_hours: result.data.net_violation_hours,
        leave_days: result.data.days.filter(day => day.status === 'NO_ATTENDANCE' || day.status === 'LEAVE').length,
        exception_days: result.data.days.filter(day => day.status === 'EXCEPTION_DAY').length,
    }
}

export async function mapWithConcurrency<T, R>(
    items: readonly T[],
    limit: number,
    mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
    if (!Number.isSafeInteger(limit) || limit < 1) {
        throw new RangeError('Concurrency limit must be a positive integer.')
    }

    const results = new Array<R>(items.length)
    let nextIndex = 0

    async function runNext(): Promise<void> {
        while (nextIndex < items.length) {
            const index = nextIndex
            nextIndex += 1
            results[index] = await mapper(items[index]!, index)
        }
    }

    await Promise.all(
        Array.from({ length: Math.min(limit, items.length) }, () => runNext()),
    )

    return results
}
