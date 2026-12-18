export interface AttendanceExportRow {
    employee: string
    team: string
    workedHours: number | null
    requiredHours: number | null
    violationHours: number | null
    leaveDays: number | null
    summaryState: 'available' | 'unavailable'
}

function escapeText(value: string): string {
    const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value
    return `"${safeValue.replace(/"/g, '""')}"`
}

function isAvailableRow(row: AttendanceExportRow): boolean {
    return row.summaryState === 'available'
        && row.workedHours !== null
        && Number.isFinite(row.workedHours)
        && row.requiredHours !== null
        && Number.isFinite(row.requiredHours)
        && row.violationHours !== null
        && Number.isFinite(row.violationHours)
        && row.leaveDays !== null
        && Number.isFinite(row.leaveDays)
}

export function buildAttendanceCsv(rows: readonly AttendanceExportRow[]): string | null {
    if (!rows.length || rows.some(row => !isAvailableRow(row))) return null

    const header = 'Employee,Team,Worked hours,Required hours,Violation hours,No-attendance days'
    const body = rows.map(row => [
        escapeText(row.employee),
        escapeText(row.team),
        row.workedHours,
        row.requiredHours,
        row.violationHours,
        row.leaveDays,
    ].join(','))

    return [header, ...body].join('\r\n')
}
