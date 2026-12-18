import { describe, expect, it } from 'vitest'
import { mapWithConcurrency, parseAggregateSummary, toSummaryMetrics } from './summary-results'
import { parseReportRange, serializeReportRange } from './date-range'
import { buildAttendanceCsv } from './csv'
import { attendanceDay, attendanceDayBounds, attendanceWallClockBounds } from '@/lib/attendance-day'
import type { AggregateSummaryResponse } from '@/types/api'

const zeroAggregate = {
    employee_id: 7,
    start_date: '2026-03-01',
    end_date: '2026-03-31',
    total_worked_hours: 0,
    total_required_hours: 0,
    total_violation_hours: 0,
    total_compensatory_hours: 0,
    net_violation_hours: 0,
    days: [{
        date: '2026-03-01',
        employee_id: 7,
        first_check_in: null,
        last_check_out: null,
        worked_hours: 0,
        core_hours_window: null,
        core_absence_hours: 0,
        penalty_hours: 0,
        base_required_hours: 0,
        effective_required_hours: 0,
        violation_hours: 0,
        status: 'WEEKEND' as const,
    }],
} satisfies AggregateSummaryResponse

describe('report summary results', () => {
    it('keeps a successful zero summary available', () => {
        expect(parseAggregateSummary(zeroAggregate)).toEqual({
            state: 'available',
            data: zeroAggregate,
        })
    })

    it('accepts real summary-aggregate payloads with omitted day employee_id, hours-keyed sessions, and negative net violations', () => {
        const backendPayload = {
            employee_id: 12,
            start_date: '2026-12-14',
            end_date: '2026-12-18',
            total_worked_hours: 34.5,
            total_required_hours: 32,
            total_violation_hours: 0.5,
            total_compensatory_hours: 4.0,
            net_violation_hours: -3.5,
            total_leaves: 0,
            days: [
                {
                    date: '2026-12-18',
                    first_check_in: '2026-12-18 09:04:00',
                    last_check_out: null,
                    worked_hours: 4.5,
                    core_absence_hours: 0,
                    penalty_hours: 0,
                    base_required_hours: 8,
                    effective_required_hours: 8,
                    violation_hours: 3.5,
                    status: 'VIOLATION',
                    exception_type: null,
                    sessions: [
                        { check_in: '2026-12-18 09:04:00', check_out: null, hours: null, is_orphan: true },
                    ],
                    notes: null,
                },
            ],
        }
        const parsed = parseAggregateSummary(backendPayload)
        expect(parsed.state).toBe('available')
        expect(toSummaryMetrics(parsed).net_violation_hours).toBe(-3.5)
    })

    it('marks a malformed aggregate unavailable instead of treating it as zero', () => {
        expect(parseAggregateSummary({
            ...zeroAggregate,
            total_worked_hours: '0',
        }).state).toBe('unavailable')
    })

    it('keeps successful zero metrics numeric and marks unavailable metrics null', () => {
        expect(toSummaryMetrics(parseAggregateSummary(zeroAggregate))).toEqual({
            summaryState: 'available',
            total_worked_hours: 0,
            total_required_hours: 0,
            total_violation_hours: 0,
            total_compensatory_hours: 0,
            net_violation_hours: 0,
            leave_days: 0,
            exception_days: 0,
        })
        expect(toSummaryMetrics(parseAggregateSummary({
            ...zeroAggregate,
            total_worked_hours: '0',
        }))).toEqual({
            summaryState: 'unavailable',
            total_worked_hours: null,
            total_required_hours: null,
            total_violation_hours: null,
            total_compensatory_hours: null,
            net_violation_hours: null,
            leave_days: null,
            exception_days: null,
        })
    })

    it('limits concurrent work and preserves the input order', async () => {
        let active = 0
        let peakActive = 0
        const results = await mapWithConcurrency([4, 1, 3, 2, 5], 2, async (value) => {
            active += 1
            peakActive = Math.max(peakActive, active)
            await new Promise(resolve => setTimeout(resolve, 5))
            active -= 1
            return value * 10
        })

        expect(peakActive).toBe(2)
        expect(results).toEqual([40, 10, 30, 20, 50])
    })

    it('rejects a non-positive concurrency limit', async () => {
        await expect(mapWithConcurrency([1], 0, async value => value)).rejects.toThrow(RangeError)
    })
})

describe('report date ranges', () => {
    it('defaults to the current PKT week and serializes inclusive filters', () => {
        expect(parseReportRange(new URLSearchParams(), '2026-03-08')).toEqual({
            from: '2026-03-02',
            to: '2026-03-08',
        })
        expect(serializeReportRange({ from: '2026-03-02', to: '2026-03-08' }, 17))
            .toBe('from=2026-03-02&to=2026-03-08&employee=17')
    })

    it('rejects malformed, reversed, and future date ranges', () => {
        const invalidRanges = [
            new URLSearchParams('from=2026-02-30&to=2026-03-08'),
            new URLSearchParams('from=2026-03-09&to=2026-03-08'),
            new URLSearchParams('from=2026-03-02&to=2026-03-09'),
            new URLSearchParams('from=2026-03-02'),
        ]

        for (const params of invalidRanges) {
            expect(parseReportRange(params, '2026-03-08')).toBeNull()
        }
    })

    it('assigns the PKT day at the exact UTC boundary', () => {
        expect(attendanceDay(Date.parse('2026-03-01T18:59:59Z'))).toBe('2026-03-01')
        expect(attendanceDay(Date.parse('2026-03-01T19:00:00Z'))).toBe('2026-03-02')
    })

    it('uses a half-open UTC range for the complete PKT day and wall-clock bounds for timestamp-without-tz', () => {
        expect(attendanceDayBounds('2026-03-02')).toEqual({
            start: '2026-03-01T19:00:00.000Z',
            end: '2026-03-02T19:00:00.000Z',
        })
        expect(attendanceWallClockBounds('2026-03-02')).toEqual({
            start: '2026-03-02T00:00:00',
            end: '2026-03-03T00:00:00',
        })
    })
})

describe('attendance report CSV', () => {
    it('escapes quotes and line breaks and neutralizes formula-like text', () => {
        expect(buildAttendanceCsv([{
            employee: '=SUM(1,2)',
            team: 'R&D "North"\r\nRemote',
            workedHours: 0,
            requiredHours: 8,
            violationHours: 0,
            leaveDays: 0,
            summaryState: 'available',
        }])).toBe([
            'Employee,Team,Worked hours,Required hours,Violation hours,No-attendance days',
            `"\'=SUM(1,2)","R&D ""North""\r\nRemote",0,8,0,0`,
        ].join('\r\n'))
    })

    it('blocks export while any included row is unavailable', () => {
        expect(buildAttendanceCsv([{
            employee: 'Employee',
            team: 'People',
            workedHours: null,
            requiredHours: null,
            violationHours: null,
            leaveDays: null,
            summaryState: 'unavailable',
        }])).toBeNull()
    })

    it.each(['=SUM(1,2)', ' +SUM(1,2)', '-cmd', '@group'])('marks %s text as safe', formulaLikeText => {
        const csv = buildAttendanceCsv([{
            employee: formulaLikeText,
            team: 'People',
            workedHours: 1,
            requiredHours: 8,
            violationHours: 0,
            leaveDays: 0,
            summaryState: 'available',
        }])

        expect(csv?.split('\r\n')[1]?.startsWith(`"'${formulaLikeText}`)).toBe(true)
    })
})
