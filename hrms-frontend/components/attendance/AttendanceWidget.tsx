'use client'

import { useAttendance } from '@/hooks/useAttendance'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useServerTime, formatTimestamp } from '@/hooks/useServerTime'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Clock, MapPin, Shield, Save, Timer, Target, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

// Helper to get button text based on step
function getCheckInButtonText(step: string, isPending: boolean): string {
    if (!isPending) return 'Check In'
    switch (step) {
        case 'location': return 'Getting location...'
        case 'verifying': return 'Verifying access...'
        case 'recording': return 'Recording...'
        default: return 'Checking In...'
    }
}

function getCheckOutButtonText(step: string, isPending: boolean): string {
    if (!isPending) return 'Check Out'
    switch (step) {
        case 'location': return 'Getting location...'
        case 'verifying': return 'Verifying access...'
        case 'recording': return 'Recording...'
        default: return 'Checking Out...'
    }
}

// Step indicator component
function StepIndicator({ step, isPending }: { step: string, isPending: boolean }) {
    if (!isPending) return null

    const steps = [
        { id: 'location', icon: MapPin, label: 'Location' },
        { id: 'verifying', icon: Shield, label: 'Verify' },
        { id: 'recording', icon: Save, label: 'Save' },
    ]

    const currentIndex = steps.findIndex(s => s.id === step)

    return (
        <div className="flex items-center justify-center gap-2 mb-3">
            {steps.map((s, index) => {
                const Icon = s.icon
                const isActive = s.id === step
                const isDone = currentIndex > index

                return (
                    <div key={s.id} className="flex items-center gap-1">
                        <div className={`
                            p-1.5 rounded-lg transition-all duration-300
                            ${isActive ? 'bg-primary/30 text-primary animate-pulse' : ''}
                            ${isDone ? 'bg-emerald-500/30 text-emerald-400' : ''}
                            ${!isActive && !isDone ? 'bg-muted text-muted-foreground' : ''}
                        `}>
                            <Icon className="h-3.5 w-3.5" />
                        </div>
                        {index < steps.length - 1 && (
                            <div className={`w-4 h-0.5 rounded ${isDone ? 'bg-emerald-500/50' : 'bg-border'}`} />
                        )}
                    </div>
                )
            })}
        </div>
    )
}

export function AttendanceWidget() {
    const { isCheckedIn, checkIn, checkOut, isCheckingIn, isCheckingOut, isLoading, todayEvents, checkInStep, checkOutStep } = useAttendance()
    const { summary: dailySummary, isLoading: summaryLoading } = useDailySummary()
    const { currentTime12, mounted } = useServerTime()

    const formatHours = (hours: number) => {
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    if (isLoading || summaryLoading) {
        return <Skeleton className="h-[280px] w-full rounded-xl bg-muted/50" />
    }

    // Calculate metrics
    const liveWorked = dailySummary?.worked_hours || 0
    const effectiveRaw = dailySummary?.effective_required_hours ?? 0
    const baseRaw = dailySummary?.base_required_hours ?? 0
    const requiredHours = effectiveRaw > 0 ? effectiveRaw : baseRaw
    const difference = liveWorked - requiredHours
    const isOnTrack = difference >= 0

    return (
        <Card className="glass-card border-border/50 overflow-hidden">
            {/* Top accent with live indicator */}
            <div className={cn(
                "h-1",
                dailySummary?.is_ongoing_session
                    ? "bg-gradient-to-r from-red-500 via-orange-500 to-red-500 animate-gradient"
                    : "bg-gradient-primary"
            )} />

            <CardContent className="p-4 md:p-6">
                {/* Header Row: Status + Core Hours */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Badge
                            className={cn(
                                "text-xs font-semibold",
                                isCheckedIn
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-muted text-muted-foreground border border-border/50'
                            )}
                        >
                            <span className={cn(
                                "w-1.5 h-1.5 rounded-full mr-1.5",
                                isCheckedIn ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground'
                            )} />
                            {isCheckedIn ? 'Checked In' : 'Not Checked In'}
                        </Badge>
                        {dailySummary?.is_ongoing_session && (
                            <Badge className="bg-red-500/20 text-red-400 border border-red-500/30 text-xs">
                                <Zap className="h-3 w-3 mr-1" />
                                Live
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-500/25 via-primary/20 to-primary/10 border border-cyan-400/50 shadow-[0_0_20px_-5px_rgba(34,211,238,0.4)] transition-all hover:scale-[1.03] group ring-1 ring-cyan-400/20">
                        <div className="p-1.5 rounded-full bg-cyan-400/20 group-hover:bg-cyan-400/30 transition-colors shadow-inner">
                            <Clock className="h-5 w-5 text-white animate-pulse-slow" />
                        </div>
                        <div className="flex flex-col justify-center">
                            <span className="text-[11px] uppercase font-bold tracking-wider text-cyan-100/90 leading-none mb-1.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
                                Core Hours
                            </span>
                            <span className="text-base font-bold tracking-tighter text-white leading-none tabular-nums drop-shadow-md">
                                {dailySummary?.core_hours_info
                                    ? `${dailySummary.core_hours_info.start} - ${dailySummary.core_hours_info.end}`
                                    : 'Not Set'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Center: Time Display + Button */}
                <div className="text-center py-4">
                    <div className="text-5xl md:text-6xl font-bold text-foreground tracking-tight">
                        {mounted ? currentTime12 : '--:--:-- --'}
                    </div>

                    {/* Step Indicator */}
                    <div className="mt-4">
                        <StepIndicator step={isCheckingIn ? checkInStep : checkOutStep} isPending={isCheckingIn || isCheckingOut} />
                    </div>

                    {/* Action Button */}
                    <div className="mt-4">
                        {isCheckedIn ? (
                            <Button
                                variant="destructive"
                                size="lg"
                                className="min-w-[180px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-lg shadow-red-500/25 transition-all duration-300 hover:shadow-red-500/40 hover:-translate-y-0.5"
                                onClick={() => checkOut()}
                                disabled={isCheckingOut}
                            >
                                {getCheckOutButtonText(checkOutStep, isCheckingOut)}
                            </Button>
                        ) : (
                            <Button
                                size="lg"
                                className="min-w-[180px] bg-gradient-primary hover:opacity-90 shadow-lg shadow-primary/25 transition-all duration-300 hover:shadow-primary/40 hover:-translate-y-0.5"
                                onClick={() => checkIn()}
                                disabled={isCheckingIn}
                            >
                                {getCheckInButtonText(checkInStep, isCheckingIn)}
                            </Button>
                        )}
                    </div>

                    {/* Last Activity */}
                    {mounted && (
                        <p className="mt-3 text-xs text-muted-foreground">
                            {todayEvents && todayEvents.length > 0
                                ? `Last activity: ${formatTimestamp(todayEvents[todayEvents.length - 1].event_timestamp)}`
                                : 'No activity today'}
                        </p>
                    )}
                </div>

                {/* Bottom: Stats Row - Integrated */}
                <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-border/50">
                    {/* Worked */}
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            <Timer className="h-4 w-4 text-emerald-400" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Worked</span>
                        </div>
                        <p className="text-xl font-bold text-emerald-400 tracking-tight">
                            {formatHours(liveWorked)}
                        </p>
                    </div>

                    {/* Required */}
                    <div className="text-center border-x border-border/30">
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            <Target className="h-4 w-4 text-blue-400" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Required</span>
                        </div>
                        <p className="text-xl font-bold text-blue-400 tracking-tight">
                            {formatHours(requiredHours)}
                        </p>
                        {/* Progress bar */}
                        <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden max-w-[80px] mx-auto">
                            <div
                                className={cn("h-full transition-all", isOnTrack ? 'bg-emerald-500' : 'bg-amber-500')}
                                style={{ width: `${requiredHours > 0 ? Math.min((liveWorked / requiredHours) * 100, 100) : 0}%` }}
                            />
                        </div>
                    </div>

                    {/* Balance */}
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Balance</span>
                        </div>
                        <p className={cn(
                            "text-xl font-bold tracking-tight",
                            isOnTrack ? 'text-emerald-400' : 'text-amber-400'
                        )}>
                            {difference >= 0 ? '+' : ''}{formatHours(Math.abs(difference))}
                        </p>
                        <p className={cn(
                            "text-xs font-medium mt-0.5",
                            isOnTrack ? 'text-emerald-400/80' : 'text-amber-400/80'
                        )}>
                            {isOnTrack ? '✓ On track' : '⚠ Behind'}
                        </p>
                    </div>
                </div>


            </CardContent>
        </Card>
    )
}
