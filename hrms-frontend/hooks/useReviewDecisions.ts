'use client'

import { useCallback, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { APPROVAL_RELATED_QUERY_KEYS } from '@/hooks/useApprovalActions'
import { createClient } from '@/lib/supabase/client'
import { entryLabel, type ReviewEntry } from '@/lib/review-requests'
import { recordedAttendanceTime } from '@/lib/attendance-day'

export type DecisionAction = 'approve' | 'reject'

export type EntryOutcome =
    | { state: 'working' }
    | { state: 'approved' }
    | { state: 'rejected' }
    | { state: 'failed'; action: DecisionAction; message: string }
    | { state: 'skipped'; message: string }

async function submitDecision(requestId: number, action: DecisionAction) {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

    let response: Response
    try {
        response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/missing-entry-${action}`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ request_id: requestId }),
        })
    } catch {
        // The decision may or may not have been recorded. Never retry automatically.
        throw new Error('The result could not be confirmed. The queue was refreshed. Check it before trying again.')
    }

    if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error || body?.message || `The request could not be ${action === 'approve' ? 'approved' : 'rejected'}.`)
    }
}

function describe(entry: ReviewEntry) {
    return `${entryLabel(entry.type)} ${recordedAttendanceTime(entry.proposedTime)}`
}

export function useReviewDecisions() {
    const queryClient = useQueryClient()
    const [outcomes, setOutcomes] = useState<Record<number, EntryOutcome>>({})
    const [busy, setBusy] = useState<ReadonlySet<number>>(new Set())
    const [announcement, setAnnouncement] = useState<{ ids: number[]; text: string }>({ ids: [], text: '' })
    // Synchronous guard: state updates land after a fast double click, a ref does not.
    const locked = useRef(new Set<number>())

    const record = useCallback((updates: Record<number, EntryOutcome>) => {
        setOutcomes(current => ({ ...current, ...updates }))
    }, [])

    const decide = useCallback(async (entries: ReviewEntry[], action: DecisionAction) => {
        // Check-in first, so a paired check-out never lands without its predecessor.
        const ordered = [...entries].sort((a, b) => (a.type === b.type ? 0 : a.type === 'CHECK_IN' ? -1 : 1))
        if (!ordered.length || ordered.some(entry => locked.current.has(entry.id))) return false
        ordered.forEach(entry => locked.current.add(entry.id))
        setBusy(new Set(locked.current))
        setAnnouncement({ ids: ordered.map(entry => entry.id), text: '' })
        record(Object.fromEntries(ordered.map(entry => [entry.id, { state: 'working' } as EntryOutcome])))

        const results: Record<number, EntryOutcome> = {}
        const done = action === 'approve' ? 'approved' : 'rejected'
        const failure = (error: unknown): EntryOutcome => ({
            state: 'failed',
            action,
            message: error instanceof Error ? error.message : 'The decision failed.',
        })

        try {
            if (action === 'approve') {
                let blocker: ReviewEntry | null = null
                for (const entry of ordered) {
                    if (blocker) {
                        results[entry.id] = {
                            state: 'skipped',
                            message: `Not attempted because the ${entryLabel(blocker.type).toLowerCase()} was not approved.`,
                        }
                        continue
                    }
                    try {
                        await submitDecision(entry.id, 'approve')
                        results[entry.id] = { state: 'approved' }
                    } catch (error) {
                        results[entry.id] = failure(error)
                        blocker = entry
                    }
                    record({ [entry.id]: results[entry.id] })
                }
            } else {
                await Promise.all(ordered.map(async entry => {
                    try {
                        await submitDecision(entry.id, 'reject')
                        results[entry.id] = { state: 'rejected' }
                    } catch (error) {
                        results[entry.id] = failure(error)
                    }
                    record({ [entry.id]: results[entry.id] })
                }))
            }

            // Revalidate the queue and everything the decision can change before reporting back.
            await Promise.all(APPROVAL_RELATED_QUERY_KEYS.map(key => queryClient.invalidateQueries({ queryKey: [key] })))

            const parts = ordered.map(entry => {
                const result = results[entry.id]
                if (result.state === done) return `${describe(entry)} ${done}.`
                if (result.state === 'failed') return `${describe(entry)} was not ${done}: ${result.message} It remains pending.`
                return `${describe(entry)} was not attempted. It remains pending.`
            })
            setAnnouncement({ ids: ordered.map(entry => entry.id), text: parts.join(' ') })
        } finally {
            ordered.forEach(entry => locked.current.delete(entry.id))
            setBusy(new Set(locked.current))
        }
        return true
    }, [queryClient, record])

    return { decide, outcomes, busy, announcement }
}
