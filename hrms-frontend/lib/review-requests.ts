import { attendanceInstant } from '@/lib/attendance-day'

export type ReviewScope = 'team' | 'organization'
export type ReviewEntryType = 'CHECK_IN' | 'CHECK_OUT'

// Both hosted queue sources are normalised to this shape before grouping.
export interface ReviewEntry {
    id: number
    employeeId: number
    employeeName: string
    employeeEmail: string
    team: string | null
    date: string
    type: ReviewEntryType
    // Offset-less PKT wall time exactly as stored with the request.
    proposedTime: string
    reason: string
    createdAt: string
}

// One reviewable unit: a paired check-in/check-out, or a lone entry.
export interface ReviewItem {
    key: string
    employeeId: number
    employeeName: string
    employeeEmail: string
    team: string | null
    date: string
    entries: ReviewEntry[]
}

interface SourceRequest {
    request_id: number
    employee_id: number
    employee_name?: string
    email?: string
    employee?: { name?: string; email?: string; Teams?: { team_name?: string } | null } | null
    date_of_entry: string
    entry_type: ReviewEntryType
    proposed_time: string
    reason: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    created_at: string
}

export function normalizeReviewRequests(requests: readonly SourceRequest[]): ReviewEntry[] {
    return requests
        .filter(request => request.status === 'PENDING')
        .map(request => ({
            id: request.request_id,
            employeeId: request.employee_id,
            employeeName: request.employee?.name?.trim() || request.employee_name?.trim() || 'Unknown employee',
            employeeEmail: request.employee?.email || request.email || '',
            team: request.employee?.Teams?.team_name ?? null,
            date: request.date_of_entry,
            type: request.entry_type,
            proposedTime: request.proposed_time,
            reason: request.reason,
            createdAt: request.created_at,
        }))
}

function time(entry: ReviewEntry) {
    const instant = attendanceInstant(entry.proposedTime)
    return Number.isFinite(instant) ? instant : 0
}

// Pairs each check-in with the next unmatched check-out that follows it on the same employee/day.
// Repeated same-type requests stay separate reviewable items rather than being dropped.
export function groupReviewItems(entries: readonly ReviewEntry[]): ReviewItem[] {
    const days = new Map<string, ReviewEntry[]>()
    for (const entry of entries) {
        const key = entry.employeeId + '|' + entry.date
        days.set(key, [...(days.get(key) ?? []), entry])
    }

    const items: ReviewItem[] = []
    const push = (group: ReviewEntry[]) => {
        const [first] = group
        items.push({
            key: String(group[0].id),
            employeeId: first.employeeId,
            employeeName: first.employeeName,
            employeeEmail: first.employeeEmail,
            team: first.team,
            date: first.date,
            entries: group,
        })
    }

    for (const day of days.values()) {
        const sorted = [...day].sort((a, b) => time(a) - time(b) || a.id - b.id)
        let open: ReviewEntry | null = null
        for (const entry of sorted) {
            if (entry.type === 'CHECK_IN') {
                if (open) push([open])
                open = entry
            } else if (open) {
                push([open, entry])
                open = null
            } else {
                push([entry])
            }
        }
        if (open) push([open])
    }

    // Oldest waiting request first, since the hosted lists order by creation time.
    const waiting = (item: ReviewItem) => Math.min(...item.entries.map(entry => Date.parse(entry.createdAt) || 0))
    return items.sort((a, b) =>
        waiting(a) - waiting(b) || a.employeeName.localeCompare(b.employeeName) || a.date.localeCompare(b.date))
}

export function parseRequestParam(value: string | null) {
    if (!value || !/^\d{1,12}$/.test(value)) return null
    const id = Number(value)
    return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function findReviewItem(items: readonly ReviewItem[], entryId: number | null) {
    if (entryId === null) return null
    return items.find(item => item.entries.some(entry => entry.id === entryId)) ?? null
}

export function entryLabel(type: ReviewEntryType) {
    return type === 'CHECK_IN' ? 'Check-in' : 'Check-out'
}
