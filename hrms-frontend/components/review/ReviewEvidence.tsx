'use client'

import { AttendanceTimeline } from '@/components/attendance/AttendanceTimeline'
import { ErrorBanner, SectionPanel, StatusPill } from '@/components/dashboard/OverviewPrimitives'
import { useDailySummary } from '@/hooks/useDailySummary'
import { formatDuration } from '@/lib/attendance-day'

export function ReviewEvidence({ employeeId, date }: { employeeId: number; date: string }) {
    const { summary, isLoading, error, refetch } = useDailySummary(date, employeeId)
    const sessions = summary?.sessions ?? []

    return (
        <SectionPanel
            headingId={`evidence-${employeeId}-${date}`}
            title="Recorded that day"
            action={
                summary ? (
                    <StatusPill tone="neutral">{formatDuration(summary.worked_hours)} worked</StatusPill>
                ) : undefined
            }
        >
            {isLoading && <p role="status" className="px-5 py-4 text-sm text-muted-foreground">Loading recorded events…</p>}
            {error && (
                <ErrorBanner
                    message={
                        summary
                            ? 'Could not refresh recorded events. Showing the last result.'
                            : 'Recorded events are unavailable. You can still decide from the proposed times.'
                    }
                    onRetry={() => void refetch()}
                    retryLabel="Retry events"
                />
            )}
            {summary && !sessions.length && (
                <p className="px-5 py-4 text-sm text-muted-foreground">No recorded events for this day.</p>
            )}
            {sessions.length > 0 && (
                <div className="bg-muted/20">
                    <AttendanceTimeline sessions={sessions} />
                </div>
            )}
        </SectionPanel>
    )
}
