'use client'

import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { Button } from '@/components/ui/button'
import { useDailySummary } from '@/hooks/useDailySummary'
import { formatDuration } from '@/lib/attendance-day'

// Recorded events for the requested day, read through the reviewer's own authorization.
// If the hosted read is denied or fails, the decision can still be made from the proposal alone.
export function ReviewEvidence({ employeeId, date }: { employeeId: number; date: string }) {
    const { summary, isLoading, error, refetch } = useDailySummary(date, employeeId)
    const sessions = summary?.sessions ?? []

    return (
        <section aria-labelledby={`evidence-${employeeId}-${date}`} className="rounded-lg border border-border bg-card">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                <h3 id={`evidence-${employeeId}-${date}`} className="text-base font-semibold">Recorded that day</h3>
                {summary && <span className="text-xs tabular-nums text-muted-foreground">{formatDuration(summary.worked_hours)} worked</span>}
            </div>
            {isLoading && <p role="status" className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Loading recorded events…</p>}
            {error && (
                <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3">
                    <p role="status" className="text-sm text-attendance-warning">
                        {summary ? 'Could not refresh recorded events. Showing the last result.' : 'Recorded events are unavailable. You can still decide from the proposed times.'}
                    </p>
                    <Button variant="outline" className="min-h-11" onClick={() => void refetch()}>Retry recorded events</Button>
                </div>
            )}
            {summary && !sessions.length && (
                <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">No recorded events for this day.</p>
            )}
            {sessions.length > 0 && (
                <div className="border-t border-border bg-muted">
                    <AttendanceTimeline sessions={sessions} />
                </div>
            )}
        </section>
    )
}
