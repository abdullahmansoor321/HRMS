'use client'

import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { useServerTime, formatTimestamp } from '@/hooks/useServerTime'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Clock, LogIn, LogOut, AlertTriangle, CheckCircle2, Timer, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DailySummaryCardProps {
    summary?: DailySummary | null
    isLoading?: boolean
    employeeId?: number
}

export function DailySummaryCard({ summary: propSummary, isLoading: propIsLoading, employeeId }: DailySummaryCardProps = {}) {
    // Use props if provided, otherwise use hook
    const hookData = useDailySummary(undefined, employeeId)
    const summary = propSummary !== undefined ? propSummary : hookData.summary
    const isLoading = propIsLoading !== undefined ? propIsLoading : hookData.isLoading

    const { serverDate } = useServerTime()

    const formatHours = (hours: number) => {
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    const formatTime = (timestamp?: string | null) => {
        if (!timestamp) return '-'
        return formatTimestamp(timestamp)
    }

    if (isLoading) {
        return <Skeleton className="h-[120px] w-full rounded-xl bg-muted/50" />
    }

    if (!summary) {
        return null // Don't show anything if no summary data
    }

    const todayStr = serverDate || ''
    const isToday = summary.date === todayStr
    const totalSessions = summary.sessions?.length || 0
    const activeSessions = (summary.sessions || []).filter(s => !s.check_out).length

    // Calculate metrics for info cards
    const liveWorked = summary.worked_hours || 0
    const effectiveRaw = summary.effective_required_hours ?? 0
    const baseRaw = summary.base_required_hours ?? 0
    const requiredHours = effectiveRaw > 0 ? effectiveRaw : baseRaw
    const difference = liveWorked - requiredHours

    // Don't render if no sessions and it's today (nothing to show)
    if (totalSessions === 0 && isToday && !['VIOLATION', 'NO_ATTENDANCE'].includes(summary.status || '')) {
        return null
    }

    return (
        <div className="space-y-3">
            {/* Session Timeline Card - Only if sessions exist */}
            {totalSessions > 0 && (
                <Card className="glass-card border-border/50">
                    <CardHeader className="pb-3 pt-4">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                            <div className="p-1.5 rounded-lg bg-blue-500/20">
                                <Timer className="h-4 w-4 text-blue-400" />
                            </div>
                            Work Sessions
                            <span className="text-xs font-normal text-muted-foreground ml-1">({totalSessions} total)</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-4">
                        <div className="space-y-2">
                            {summary.sessions!.map((session, idx) => {
                                const isActive = !session.check_out
                                return (
                                    <div
                                        key={idx}
                                        className={cn(
                                            "flex items-center justify-between p-3 rounded-xl border transition-colors",
                                            isActive
                                                ? 'bg-blue-500/10 border-blue-500/30'
                                                : 'bg-muted/30 border-border/30'
                                        )}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className={cn(
                                                "text-xs font-bold w-8 h-8 rounded-lg flex items-center justify-center",
                                                isActive ? "bg-blue-500/20 text-blue-400" : "bg-muted text-muted-foreground"
                                            )}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex items-center gap-3 text-sm">
                                                <div className="flex items-center gap-1.5">
                                                    <LogIn className="h-3.5 w-3.5 text-emerald-400" />
                                                    <span className="text-emerald-400 font-medium">{formatTime(session.check_in)}</span>
                                                </div>
                                                <span className="text-muted-foreground">→</span>
                                                <div className="flex items-center gap-1.5">
                                                    <LogOut className={cn("h-3.5 w-3.5", isActive ? "text-blue-400" : "text-red-400")} />
                                                    <span className={isActive ? 'text-blue-400 font-medium' : 'text-red-400 font-medium'}>
                                                        {isActive ? 'Active' : formatTime(session.check_out)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {session.duration_hours !== undefined && session.duration_hours > 0 && (
                                            <span className="text-xs text-muted-foreground font-medium">
                                                {formatHours(session.duration_hours)}
                                            </span>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}


            {/* Past day status cards */}
            {!isToday && summary.status === 'OK' && (
                <div className="flex items-center gap-2 px-4 py-3 bg-emerald-500/10 rounded-xl border border-emerald-500/30">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                    <p className="text-xs text-emerald-400">
                        ✓ All requirements met • Worked {formatHours(liveWorked)} of {formatHours(requiredHours)} required
                    </p>
                </div>
            )}

            {!isToday && summary.status === 'VIOLATION' && (
                <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 rounded-xl border border-red-500/30">
                    <AlertTriangle className="h-4 w-4 text-red-400 flex-shrink-0" />
                    <p className="text-xs text-red-400">
                        Violation • Worked {formatHours(liveWorked)} but {formatHours(requiredHours)} required (short {formatHours(Math.abs(difference))})
                    </p>
                </div>
            )}

            {summary.status === 'NO_ATTENDANCE' && (
                <div className="flex items-center gap-2 px-4 py-3 bg-orange-500/10 rounded-xl border border-orange-500/30">
                    <AlertCircle className="h-4 w-4 text-orange-400 flex-shrink-0" />
                    <p className="text-xs text-orange-400">
                        No attendance recorded • Submit a missing entry request if you worked
                    </p>
                </div>
            )}
        </div>
    )
}
