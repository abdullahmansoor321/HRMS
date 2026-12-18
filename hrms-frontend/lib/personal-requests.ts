import type { MyMissingEntryRequest } from '@/hooks/useMyRequests'

export type PersonalRequestGroup =
    | { type: 'pair'; date: string; checkIn: MyMissingEntryRequest; checkOut: MyMissingEntryRequest }
    | { type: 'single'; date: string; req: MyMissingEntryRequest }

export function personalSessionStatus(session: { checkIn?: MyMissingEntryRequest; checkOut?: MyMissingEntryRequest }) {
    const statuses = [session.checkIn?.status, session.checkOut?.status]
    if (statuses.includes('REJECTED')) return 'REJECTED'
    if (statuses.includes('PENDING')) return 'PENDING'
    return 'APPROVED'
}

export function groupPersonalRequests(requests: MyMissingEntryRequest[]) {
    const byDate = new Map<string, { checkIns: MyMissingEntryRequest[]; checkOuts: MyMissingEntryRequest[] }>()
    for (const request of requests) {
        const day = byDate.get(request.date_of_entry) ?? { checkIns: [], checkOuts: [] }
        if (request.entry_type === 'CHECK_IN') day.checkIns.push(request)
        else day.checkOuts.push(request)
        byDate.set(request.date_of_entry, day)
    }
    const groups: PersonalRequestGroup[] = []
    for (const [date, { checkIns, checkOuts }] of [...byDate].sort(([a], [b]) => b.localeCompare(a))) {
        for (let index = 0; index < Math.max(checkIns.length, checkOuts.length); index++) {
            const checkIn = checkIns[index]
            const checkOut = checkOuts[index]
            if (checkIn && checkOut) groups.push({ type: 'pair', date, checkIn, checkOut })
            else if (checkIn ?? checkOut) groups.push({ type: 'single', date, req: checkIn ?? checkOut })
        }
    }
    return groups
}
