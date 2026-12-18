'use client'

import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import { useMissingEntry } from '@/hooks/useMissingEntry'
import { useAuth } from '@/contexts/AuthContext'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { attendanceInstant, attendancePickerDate, attendanceTime, recordedAttendanceTime } from '@/lib/attendance-day'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/ui/date-picker'
import { TimePicker } from '@/components/ui/time-picker'
import { Clock, LogIn, LogOut, AlertCircle, CheckCircle2, Calendar, Clock3, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { toast } from 'sonner'

interface AttendanceEvent {
    event_id: number
    event_type: 'CHECK_IN' | 'CHECK_OUT'
    event_timestamp: string
}

interface PendingRequest {
    request_id: number
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string
    status: string
}

type RequestMode = 'full_session' | 'checkout_only'

export function MissingEntryModal({
    triggerLabel = 'Request Missing Entry',
    triggerClassName,
    triggerVariant = 'outline',
    initialDateStr,
}: {
    triggerLabel?: string
    triggerClassName?: string
    triggerVariant?: 'default' | 'outline' | 'gold' | 'secondary' | 'ghost'
    initialDateStr?: string
}) {
    const [open, setOpen] = useState(false)
    const { submitRequest, isSubmitting } = useMissingEntry()
    const { profile } = useAuth()
    const { day: serverDate, time: serverTime } = useAttendanceClock()
    const supabase = createClient()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [checkInTime, setCheckInTime] = useState('')
    const [checkOutTime, setCheckOutTime] = useState('')
    const [reason, setReason] = useState('')

    // Existing attendance data for selected date
    const [existingEvents, setExistingEvents] = useState<AttendanceEvent[]>([])
    // Existing PENDING requests for selected date (to detect conflicts)
    const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([])
    const [isLoadingEvents, setIsLoadingEvents] = useState(false)
    const [requestMode, setRequestMode] = useState<RequestMode>('full_session')

    // Form error state
    const [formError, setFormError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    // Conflict warnings (non-blocking but informative)
    const [conflictWarnings, setConflictWarnings] = useState<string[]>([])

    // Use server time for all validations to prevent client-side time manipulation
    const getServerNow = () => serverDate && serverTime !== '—' ? attendanceInstant(serverDate + 'T' + serverTime + ':00') : Date.now()
    const today = serverDate ? attendancePickerDate(serverDate) : undefined
    const sevenDaysAgo = today ? subDays(today, 7) : undefined

    // Fetch existing attendance events AND pending requests when date changes
    useEffect(() => {
        if (!date || !profile?.employee_id) {
            setExistingEvents([])
            setPendingRequests([])
            setRequestMode('full_session')
            setConflictWarnings([])
            return
        }

        const fetchEventsAndRequests = async () => {
            setIsLoadingEvents(true)
            setConflictWarnings([])
            const dateStr = format(date, 'yyyy-MM-dd')

            // Fetch existing attendance events
            const { data: eventsData, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('event_id, event_type, event_timestamp')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${dateStr}T00:00:00`)
                .lt('event_timestamp', `${dateStr}T23:59:59`)
                .order('event_timestamp', { ascending: true })

            // Fetch pending requests for this date (to detect potential conflicts)
            const { data: pendingData, error: pendingError } = await supabase
                .from('MissingEntryRequests')
                .select('request_id, entry_type, proposed_time, status')
                .eq('employee_id', profile.employee_id)
                .eq('date_of_entry', dateStr)
                .eq('status', 'PENDING')
                .order('proposed_time', { ascending: true })

            if (!eventsError && eventsData) {
                setExistingEvents(eventsData)

                // Determine mode based on existing events
                const lastEvent = eventsData[eventsData.length - 1]

                if (lastEvent && lastEvent.event_type === 'CHECK_IN') {
                    // Dangling check-in - needs checkout only
                    setRequestMode('checkout_only')
                    setCheckInTime(recordedAttendanceTime(lastEvent.event_timestamp))
                } else {
                    // Either no events, or last event is CHECK_OUT (complete sessions)
                    setRequestMode('full_session')
                    setCheckInTime('')
                }
                setCheckOutTime('')
            }

            if (!pendingError && pendingData) {
                setPendingRequests(pendingData)

                // Generate warnings if there are pending requests
                const warnings: string[] = []
                const pendingCheckIns = pendingData.filter(r => r.entry_type === 'CHECK_IN')
                const pendingCheckOuts = pendingData.filter(r => r.entry_type === 'CHECK_OUT')

                if (pendingCheckIns.length > 0) {
                    warnings.push(`You have ${pendingCheckIns.length} pending CHECK_IN request(s) for this date awaiting approval`)
                }
                if (pendingCheckOuts.length > 0) {
                    warnings.push(`You have ${pendingCheckOuts.length} pending CHECK_OUT request(s) for this date awaiting approval`)
                }
                setConflictWarnings(warnings)
            }

            setIsLoadingEvents(false)
        }

        fetchEventsAndRequests()
    }, [date, profile?.employee_id, supabase])

    // Manual mode override
    const handleToggleMode = () => {
        const nextMode = requestMode === 'full_session' ? 'checkout_only' : 'full_session'
        setRequestMode(nextMode)

        // If switching back to checkout_only, restore the last check-in time if it exists
        if (nextMode === 'checkout_only' && existingEvents.length > 0) {
            const lastEvent = existingEvents[existingEvents.length - 1]
            if (lastEvent.event_type === 'CHECK_IN') {
                setCheckInTime(recordedAttendanceTime(lastEvent.event_timestamp))
            }
        } else if (nextMode === 'full_session') {
            setCheckInTime('')
        }
        setCheckOutTime('')
        setFormError(null)
        setFieldErrors({})
    }

    const resetForm = () => {
        setDate(undefined)
        setCheckInTime('')
        setCheckOutTime('')
        setReason('')
        setExistingEvents([])
        setPendingRequests([])
        setRequestMode('full_session')
        setConflictWarnings([])
        setFormError(null)
        setFieldErrors({})
    }

    /**
     * Validate times and check for conflicts against:
     * 1. Existing AttendanceEvents in DB
     * 2. Pending MissingEntryRequests (not yet approved)
     * 
     * This mirrors the backend validation in missing-entry-approve to prevent
     * submitting requests that will be rejected by the approver.
     */
    const validateTimes = (): string | null => {
        // Clear previous errors
        setFormError(null)
        setFieldErrors({})

        if (!date) {
            setFieldErrors(prev => ({ ...prev, date: 'Please select a date' }))
            return 'Please select a date'
        }

        const dateStr = format(date, 'yyyy-MM-dd')
        // Use server time to prevent client-side time manipulation
        const now = getServerNow()

        // Validate date is within last 7 days (using server date)
        if (!sevenDaysAgo) return 'Attendance clock is loading. Try again.'
        if (date < sevenDaysAgo) {
            setFieldErrors(prev => ({ ...prev, date: 'Requests can only be submitted for dates within the last 7 days' }))
            return 'Requests can only be submitted for dates within the last 7 days'
        }

        if (requestMode === 'full_session') {
            if (!checkInTime) {
                setFieldErrors(prev => ({ ...prev, checkInTime: 'Please select check-in time' }))
                return 'Please select check-in time'
            }
            if (!checkOutTime) {
                setFieldErrors(prev => ({ ...prev, checkOutTime: 'Please select check-out time' }))
                return 'Please select check-out time'
            }

            const checkInDateTime = attendanceInstant(`${dateStr}T${checkInTime}:00`)
            const checkOutDateTime = attendanceInstant(`${dateStr}T${checkOutTime}:00`)

            if (checkInDateTime > now) {
                setFieldErrors(prev => ({ ...prev, checkInTime: 'Check-in time cannot be in the future' }))
                return 'Check-in time cannot be in the future'
            }
            if (checkOutDateTime > now) {
                setFieldErrors(prev => ({ ...prev, checkOutTime: 'Check-out time cannot be in the future' }))
                return 'Check-out time cannot be in the future'
            }
            if (checkOutDateTime <= checkInDateTime) {
                setFieldErrors(prev => ({ ...prev, checkOutTime: 'Check-out must be after check-in' }))
                return 'Check-out must be after check-in'
            }

            // === BACKEND-MATCHING CONFLICT DETECTION FOR CHECK_IN ===
            const checkInTimestamp = `${dateStr} ${checkInTime}:00`
            const checkOutTimestamp = `${dateStr} ${checkOutTime}:00`

            // Normalize timestamp format: convert ISO format (T) to space-separated format
            const normalizeTimestamp = (ts: string) => ts.replace('T', ' ').substring(0, 19)

            // Combine existing events + pending requests to simulate post-approval state
            const allEvents = [
                ...existingEvents.map(e => ({
                    type: e.event_type,
                    time: normalizeTimestamp(e.event_timestamp),
                    source: 'approved' as const
                })),
                ...pendingRequests.map(r => ({
                    type: r.entry_type,
                    time: normalizeTimestamp(r.proposed_time),
                    source: 'pending' as const
                }))
            ].sort((a, b) => a.time.localeCompare(b.time))

            // Find event immediately before proposed CHECK_IN
            const eventBeforeCheckIn = allEvents
                .filter(e => e.time <= checkInTimestamp)
                .pop()

            // CHECK_IN conflict: Cannot have another CHECK_IN before without CHECK_OUT
            if (eventBeforeCheckIn && eventBeforeCheckIn.type === 'CHECK_IN') {
                const msg = eventBeforeCheckIn.source === 'pending'
                    ? 'You already have a pending CHECK_IN request before this time. Wait for approval or cancel it first.'
                    : 'There is already a CHECK_IN before this time without a CHECK_OUT. Add a CHECK_OUT for that session first.'
                setFieldErrors(prev => ({ ...prev, checkInTime: msg }))
                return msg
            }

            // === OVERLAP DETECTION ===
            // Check for any COMPLETE existing sessions that overlap with our proposed session
            // A session can be from: approved events OR pending requests
            // So we need to check BOTH existingEvents AND pendingRequests

            let checkInIndex = 0
            for (let i = 0; i < allEvents.length; i++) {
                if (allEvents[i].type === 'CHECK_IN') {
                    checkInIndex = i
                    // Find the corresponding CHECK_OUT for this CHECK_IN
                    const correspondingCheckOut = allEvents.slice(i + 1).find(e => e.type === 'CHECK_OUT')
                    if (correspondingCheckOut) {
                        const existingSessionStart = allEvents[i].time
                        const existingSessionEnd = correspondingCheckOut.time

                        // Check if our proposed session overlaps with this existing session
                        // Overlap exists if: our CHECK_IN < existing CHECK_OUT AND our CHECK_OUT > existing CHECK_IN
                        const overlapCondition = checkInTimestamp < existingSessionEnd && checkOutTimestamp > existingSessionStart

                        if (overlapCondition) {
                            const overlapStart = format(new Date(existingSessionStart.replace(' ', 'T')), 'h:mm a')
                            const overlapEnd = format(new Date(existingSessionEnd.replace(' ', 'T')), 'h:mm a')
                            const msg = `Your session overlaps with existing session from ${overlapStart} to ${overlapEnd}. Choose different times.`
                            setFieldErrors(prev => ({ ...prev, checkInTime: msg }))
                            return msg
                        }
                    }
                }
            }

            // Check if there's any event BETWEEN our CHECK_IN and CHECK_OUT times (would create invalid sequence)
            const eventBetween = allEvents.find(e => e.time > checkInTimestamp && e.time < checkOutTimestamp)
            if (eventBetween) {
                const eventTime = format(new Date(eventBetween.time.replace(' ', 'T')), 'h:mm a')
                const eventLabel = eventBetween.type === 'CHECK_IN' ? 'check-in' : 'check-out'
                const msg = `There is a ${eventLabel} at ${eventTime} between your check-in and check-out. Adjust your times.`
                setFieldErrors(prev => ({ ...prev, checkOutTime: msg }))
                return msg
            }

        } else {
            // checkout_only mode
            if (!checkOutTime) {
                setFieldErrors(prev => ({ ...prev, checkOutTime: 'Please select check-out time' }))
                return 'Please select check-out time'
            }

            const checkOutDateTime = attendanceInstant(`${dateStr}T${checkOutTime}:00`)
            if (checkOutDateTime > now) {
                setFieldErrors(prev => ({ ...prev, checkOutTime: 'Check-out time cannot be in the future' }))
                return 'Check-out time cannot be in the future'
            }

            // Ensure checkout is after the dangling check-in (last event)
            if (existingEvents.length > 0) {
                const lastCheckIn = existingEvents[existingEvents.length - 1]
                const lastCheckInTime = attendanceInstant(lastCheckIn.event_timestamp)

                // For checkout-only, ensure it's after the dangling CHECK_IN
                if (checkOutDateTime <= lastCheckInTime) {
                    const message = `Check-out must be after the check-in at ${attendanceTime(lastCheckInTime)}`
                    setFieldErrors(prev => ({ ...prev, checkOutTime: message }))
                    return message
                }
            }

            // Check for existing pending CHECK_OUT requests for this date
            const pendingCheckOuts = pendingRequests.filter(r => r.entry_type === 'CHECK_OUT')
            if (pendingCheckOuts.length > 0) {
                const msg = 'You already have a pending CHECK_OUT request for this date. Wait for approval or cancel it first.'
                setFieldErrors(prev => ({ ...prev, checkOutTime: msg }))
                return msg
            }

            // Check for CHECK_OUT events after proposed time
            const checkOutTimestamp = `${dateStr} ${checkOutTime}:00`
            const eventAfter = existingEvents.find(e => e.event_timestamp > checkOutTimestamp)
            if (eventAfter && eventAfter.event_type === 'CHECK_OUT') {
                const msg = 'There is already a CHECK_OUT after this time. This would create duplicate check-outs.'
                setFieldErrors(prev => ({ ...prev, checkOutTime: msg }))
                return msg
            }
        }

        if (!reason.trim()) {
            setFieldErrors(prev => ({ ...prev, reason: 'Please provide a reason' }))
            return 'Please provide a reason'
        }

        return null
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const validationError = validateTimes()
        if (validationError) {
            setFormError(validationError)
            toast.error(validationError)
            return
        }

        const dateStr = format(date!, 'yyyy-MM-dd')

        // Submit requests based on mode
        if (requestMode === 'full_session') {
            try {
                // Submit check-in request
                await new Promise<void>((resolve, reject) => {
                    submitRequest(
                        {
                            date_of_entry: dateStr,
                            entry_type: 'CHECK_IN',
                            proposed_time: `${dateStr} ${checkInTime}:00`,
                            reason,
                        },
                        {
                            onSuccess: () => resolve(),
                            onError: (err) => reject(err),
                        }
                    )
                })

                // Submit check-out request
                await new Promise<void>((resolve, reject) => {
                    submitRequest(
                        {
                            date_of_entry: dateStr,
                            entry_type: 'CHECK_OUT',
                            proposed_time: `${dateStr} ${checkOutTime}:00`,
                            reason,
                        },
                        {
                            onSuccess: () => resolve(),
                            onError: (err) => reject(err),
                        }
                    )
                })

                toast.success('Session request submitted', {
                    description: 'Both check-in and check-out requests have been submitted for approval'
                })
                setOpen(false)
                resetForm()
            } catch (err: any) {
                const msg = err?.message || 'Failed to submit requests. Please try again.'
                setFormError(msg)
                toast.error(msg)
            }
        } else {
            // Only checkout needed (dangling check-in exists)
            try {
                await new Promise<void>((resolve, reject) => {
                    submitRequest(
                        {
                            date_of_entry: dateStr,
                            entry_type: 'CHECK_OUT',
                            proposed_time: `${dateStr} ${checkOutTime}:00`,
                            reason,
                        },
                        {
                            onSuccess: () => resolve(),
                            onError: (err) => reject(err),
                        }
                    )
                })
                toast.success('Check-out request submitted', {
                    description: 'Your missing check-out request has been submitted for approval'
                })
                setOpen(false)
                resetForm()
            } catch (err: any) {
                const msg = err?.message || 'Failed to submit request. Please try again.'
                setFormError(msg)
                toast.error(msg)
            }
        }
    }

    const canSubmit = () => {
        if (!date || !reason.trim()) return false
        if (requestMode === 'full_session') {
            return !!checkInTime && !!checkOutTime
        }
        return !!checkOutTime
    }

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            setOpen(isOpen)
            if (isOpen && initialDateStr) {
                setDate(attendancePickerDate(initialDateStr))
                setFormError(null)
                setFieldErrors({})
            }
            if (!isOpen) resetForm()
        }}>
            <DialogTrigger asChild>
                <Button variant={triggerVariant} className={cn('min-h-10', triggerClassName)}>{triggerLabel}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-5xl max-h-[90dvh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock3 className="h-5 w-5 text-blue-600" />
                        Request Missing Session
                    </DialogTitle>
                    <DialogDescription>
                        Report a missed check-in or check-out. Select a date to view your existing entries and submit corrections.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto py-4 md:grid-cols-2 md:gap-8">
                    {/* LEFT COLUMN: Date & Review */}
                    <div className="min-w-0 space-y-6 md:border-r md:border-border/50 md:pr-8">
                        {/* Form error card */}
                        {formError && (
                            <div className="mb-4">
                                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4">
                                    <p className="font-medium text-red-400">{formError}</p>
                                </div>
                            </div>
                        )}
                        {/* Step 1: Date Selection */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                <Calendar className="h-4 w-4 text-primary" />
                                <h3 className="font-semibold text-foreground">Select Date</h3>
                            </div>
                            <DatePicker
                                value={date}
                                onChange={(d) => { setDate(d); setFieldErrors(prev => ({ ...prev, date: '' })); setFormError(null); }}
                                ariaLabel="Attendance date"
                                placeholder="Select date"
                                minDate={sevenDaysAgo}
                                maxDate={today}
                                todayDate={today}
                            />
                            {fieldErrors.date && <p className="text-sm text-red-600 mt-1">{fieldErrors.date}</p>}
                            <p className="text-xs text-muted-foreground">
                                Last 7 days only
                            </p>
                        </div>

                        {/* Step 2: View Existing Entries */}
                        {date && !isLoadingEvents && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                    <Clock className="h-4 w-4 text-primary" />
                                    <h3 className="font-semibold text-foreground">Current Entries</h3>
                                </div>

                                {/* Pending Requests Warning */}
                                {conflictWarnings.length > 0 && (
                                    <Card className="p-3 bg-amber-500/10 border-amber-500/30">
                                        <div className="flex items-start gap-2">
                                            <ShieldAlert className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                                            <div className="space-y-1">
                                                <div className="text-sm font-medium text-amber-400">Pending Requests</div>
                                                {conflictWarnings.map((warning, idx) => (
                                                    <div key={idx} className="text-xs text-amber-400/80">{warning}</div>
                                                ))}
                                            </div>
                                        </div>
                                    </Card>
                                )}

                                <Card className="p-4 bg-gradient-to-br from-primary/10 to-blue-500/10 border-border/50">
                                    <div className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
                                        {format(date, 'EEE, MMM d')}
                                    </div>

                                    <div className="space-y-2">
                                        {existingEvents.length === 0 ? (
                                            <div className="rounded-xl p-4 bg-muted/50 border-2 border-dashed border-border text-center">
                                                <div className="text-sm text-muted-foreground italic">No attendance records for this date</div>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Group events into sessions */}
                                                {(() => {
                                                    const sessions: Array<{ checkIn?: AttendanceEvent, checkOut?: AttendanceEvent }> = []
                                                    for (let i = 0; i < existingEvents.length; i++) {
                                                        const event = existingEvents[i]
                                                        if (event.event_type === 'CHECK_IN') {
                                                            const nextEvent = existingEvents[i + 1]
                                                            if (nextEvent?.event_type === 'CHECK_OUT') {
                                                                sessions.push({ checkIn: event, checkOut: nextEvent })
                                                                i++ // Skip the checkout since we paired it
                                                            } else {
                                                                sessions.push({ checkIn: event })
                                                            }
                                                        }
                                                    }

                                                    // Reverse to show latest sessions first
                                                    sessions.reverse()

                                                    return sessions.map((session, idx) => (
                                                        <div key={idx} className="rounded-xl p-2 bg-card border border-border/50">
                                                            <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">
                                                                Session {sessions.length - idx}
                                                            </div>
                                                            <div className="flex items-center justify-between text-xs">
                                                                <div className="flex items-center gap-1.5">
                                                                    <LogIn className="h-3 w-3 text-emerald-400" />
                                                                    <span className="font-semibold text-emerald-400">
                                                                        {session.checkIn && format(new Date(session.checkIn.event_timestamp), 'h:mm a')}
                                                                    </span>
                                                                </div>
                                                                <span className="text-muted-foreground">→</span>
                                                                <div className="flex items-center gap-1.5">
                                                                    <LogOut className="h-3 w-3 text-red-400" />
                                                                    <span className="font-semibold text-red-400">
                                                                        {session.checkOut
                                                                            ? format(new Date(session.checkOut.event_timestamp), 'h:mm a')
                                                                            : <span className="italic text-muted-foreground">Pending</span>
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                })()}
                                            </>
                                        )}
                                    </div>
                                </Card>

                                {/* Mode Indicator */}
                                <div className={cn(
                                    "rounded-xl p-3 border-l-4 text-sm transition-all",
                                    requestMode === 'full_session'
                                        ? "bg-blue-500/10 border-l-blue-500 text-blue-400"
                                        : "bg-amber-500/10 border-l-amber-500 text-amber-400"
                                )}>
                                    <div className="font-semibold mb-1">
                                        {requestMode === 'full_session'
                                            ? "📋 New Session Mode"
                                            : "📋 Checkout Only Mode"}
                                    </div>
                                    <div className="text-xs opacity-80">
                                        {requestMode === 'full_session'
                                            ? existingEvents.length > 0
                                                ? "You can add a missing session at any time (even between existing sessions)"
                                                : "Create your first session for this day"
                                            : "Complete the pending check-in"}
                                    </div>
                                </div>
                            </div>
                        )}

                        {isLoadingEvents && date && (
                            <div className="flex items-center justify-center py-8 text-blue-600">
                                <Clock className="h-5 w-5 animate-spin mr-2" />
                                <span className="text-sm">Loading...</span>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Times & Reason */}
                    <div className="min-w-0 space-y-6 md:pl-4">
                        {date && !isLoadingEvents && (
                            <>
                                {/* Step 3: Provide Times */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                        <Clock3 className="h-4 w-4 text-primary" />
                                        <h3 className="font-semibold text-foreground">Proposed Times</h3>
                                    </div>

                                    <div className="space-y-4">
                                        {requestMode === 'full_session' ? (
                                            <div className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label className="flex items-center gap-2 font-medium text-foreground">
                                                        <LogIn className="h-4 w-4 text-emerald-400" />
                                                        Check In Time
                                                    </Label>
                                                    <TimePicker
                                                        ariaLabel="Check-in time"
                                                        currentTime={serverTime === '—' ? undefined : serverTime}
                                                        value={checkInTime}
                                                        onChange={(v) => { setCheckInTime(v); setFieldErrors(prev => ({ ...prev, checkInTime: '' })); setFormError(null); }}
                                                        placeholder="HH:MM"
                                                    />
                                                    {fieldErrors.checkInTime && <p className="text-sm text-red-600 mt-1">{fieldErrors.checkInTime}</p>}
                                                </div>
                                                {existingEvents.length > 0 && existingEvents[existingEvents.length - 1].event_type === 'CHECK_IN' && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={handleToggleMode}
                                                        className="h-auto min-h-11 max-w-full whitespace-normal text-left text-xs text-primary"
                                                    >
                                                        Click here to complete the ongoing session instead
                                                    </Button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 relative group">
                                                    <Label className="flex items-center gap-2 font-medium text-foreground mb-2">
                                                        <LogIn className="h-4 w-4 text-emerald-400" />
                                                        Existing Check In
                                                    </Label>
                                                    <div className="text-lg font-bold text-emerald-400 text-center bg-card rounded-lg p-3 border border-border/50">
                                                        {checkInTime}
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={handleToggleMode}
                                                        className="absolute -top-2 -right-2 h-7 rounded-full shadow-lg border border-border"
                                                    >
                                                        Add New Session Instead
                                                    </Button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Check-out Time Input */}
                                        <div className="space-y-2">
                                            <Label className="flex items-center gap-2 font-medium text-foreground">
                                                <LogOut className="h-4 w-4 text-red-400" />
                                                Check Out Time
                                            </Label>
                                            <TimePicker
                                                ariaLabel="Check-out time"
                                                currentTime={serverTime === '—' ? undefined : serverTime}
                                                value={checkOutTime}
                                                onChange={(v) => { setCheckOutTime(v); setFieldErrors(prev => ({ ...prev, checkOutTime: '' })); setFormError(null); }}
                                                placeholder="HH:MM"
                                            />
                                            {fieldErrors.checkOutTime && <p className="text-sm text-red-600 mt-1">{fieldErrors.checkOutTime}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Step 4: Reason */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                        <AlertCircle className="h-4 w-4 text-primary" />
                                        <h3 className="font-semibold text-foreground">Reason</h3>
                                    </div>
                                    <Textarea
                                        aria-label="Reason" value={reason}
                                        onChange={(e) => { setReason(e.target.value); setFieldErrors(prev => ({ ...prev, reason: '' })); setFormError(null); }}
                                        placeholder="Why was this entry missed? (e.g., forgot to clock in/out, system issue, network problem, etc.)"
                                        className="min-h-[100px] resize-none"
                                        required
                                    />
                                    {fieldErrors.reason && <p className="text-sm text-red-600 mt-1">{fieldErrors.reason}</p>}
                                </div>
                            </>
                        )}
                    </div>
                </form>

                <DialogFooter className="border-t pt-4 mt-6 flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    {date && !isLoadingEvents && (
                        <Button
                            type="submit"
                            disabled={isSubmitting || !canSubmit()}
                            className="min-w-[140px] bg-blue-600 hover:bg-blue-700"
                            onClick={handleSubmit}
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 animate-spin" />
                                    Submitting...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4" />
                                    Submit Request
                                </span>
                            )}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
