import type { DailySummarySession } from '@/hooks/useDailySummary'
import { recordedAttendanceTime, formatDuration } from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

function Punch({ timestamp, label, kind, ongoing = false }: {
    timestamp: string | null
    label: string
    kind: 'in' | 'out'
    ongoing?: boolean
}) {
    return (
        <li className="grid min-h-6 grid-cols-[3rem_.75rem_minmax(0,1fr)] items-center gap-2">
            {timestamp ? (
                <time dateTime={timestamp.replace(' ', 'T')} className="font-mono text-sm font-medium tabular-nums">
                    {recordedAttendanceTime(timestamp)}
                </time>
            ) : (
                <span aria-hidden="true" className="text-muted-foreground">—</span>
            )}
            <span
                aria-hidden="true"
                className={cn(
                    'relative mx-auto size-2.5 rounded-full border-2',
                    timestamp ? 'border-primary' : 'border-input bg-card',
                    kind === 'in' ? 'bg-primary' : 'bg-card',
                    ongoing && 'border-attendance-positive bg-attendance-positive-surface',
                )}
            />
            <span className={cn('text-sm', ongoing ? 'font-medium text-attendance-positive' : 'text-muted-foreground')}>{label}</span>
        </li>
    )
}

export function AttendanceTimeline({ sessions }: { sessions: DailySummarySession[] }) {
    return (
        <ol aria-label="Recorded sessions" className="divide-y divide-border">
            {sessions.map((session) => {
                const ongoing = !session.check_out && session.is_ongoing
                const missing = !session.check_out && !ongoing
                return (
                    <li
                        key={session.check_in + '-' + session.check_out}
                        className={cn(
                            'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-4 sm:gap-4 sm:px-5',
                            ongoing && 'bg-attendance-positive-surface/45',
                        )}
                    >
                        <ol data-open={ongoing || undefined} className="attendance-punches relative flex flex-col gap-2">
                            <Punch timestamp={session.check_in} label="Checked in" kind="in" />
                            <Punch
                                timestamp={session.check_out}
                                label={session.check_out ? 'Checked out' : ongoing ? 'Session open' : 'Check-out missing'}
                                kind="out"
                                ongoing={ongoing}
                            />
                        </ol>
                        <div className="text-right">
                            <span className="block text-sm font-semibold tabular-nums">{formatDuration(session.hours ?? session.duration_hours)}</span>
                            {ongoing && <span className="text-xs text-attendance-positive">So far</span>}
                            {missing && <span className="text-xs text-attendance-warning">Incomplete</span>}
                        </div>
                    </li>
                )
            })}
        </ol>
    )
}
