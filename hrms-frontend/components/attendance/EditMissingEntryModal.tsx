'use client'

import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import { useMissingEntry, type UpdateMissingEntryRequest } from '@/hooks/useMissingEntry'
import { useAuth } from '@/contexts/AuthContext'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { attendanceInstant, attendancePickerDate, recordedAttendanceTime } from '@/lib/attendance-day'
import { createClient } from '@/lib/supabase/client'
import { type MyMissingEntryRequest } from '@/hooks/useMyRequests'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/ui/date-picker'
import { TimePicker } from '@/components/ui/time-picker'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { AlertCircle, ShieldAlert, Clock3, Calendar, Clock, LogIn, LogOut, CheckCircle2 } from 'lucide-react'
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

interface EditMissingEntryModalProps {
    request: MyMissingEntryRequest | null
    session?: { checkIn?: MyMissingEntryRequest, checkOut?: MyMissingEntryRequest } | null
    open: boolean
    onOpenChange: (open: boolean) => void
    restoreFocus?: () => void
}

export function EditMissingEntryModal({ request, session, open, onOpenChange, restoreFocus }: EditMissingEntryModalProps) {
    const { updateRequest, isUpdating } = useMissingEntry()
    const { profile } = useAuth()
    const { day: serverDate, time: serverTime } = useAttendanceClock()
    const supabase = createClient()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [checkInTime, setCheckInTime] = useState('')
    const [checkOutTime, setCheckOutTime] = useState('')
    const [reason, setReason] = useState('')

    // For conflict detection
    const [existingEvents, setExistingEvents] = useState<AttendanceEvent[]>([])
    const [otherPendingRequests, setOtherPendingRequests] = useState<PendingRequest[]>([])
    const [partnerRequest, setPartnerRequest] = useState<PendingRequest | null>(null)
    const [partnerTime, setPartnerTime] = useState('')
    const [isLoadingEvents, setIsLoadingEvents] = useState(false)

    // Error state
    const [formError, setFormError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [conflictWarnings, setConflictWarnings] = useState<string[]>([])

    // Use server time for all validations to prevent client-side time manipulation
    const getServerNow = () => serverDate && serverTime !== '—' ? attendanceInstant(serverDate + 'T' + serverTime + ':00') : Date.now()
    const today = serverDate ? attendancePickerDate(serverDate) : undefined
    const sevenDaysAgo = today ? subDays(today, 7) : undefined

    // Populate form when request or session changes
    useEffect(() => {
        if (session) {
            const any = session.checkIn ?? session.checkOut
            if (any) setDate(attendancePickerDate(any.date_of_entry))

            // Prefill both sides from session when available
            setCheckInTime(session.checkIn ? recordedAttendanceTime(session.checkIn.proposed_time) : '')
            setCheckOutTime(session.checkOut ? recordedAttendanceTime(session.checkOut.proposed_time) : '')

            // If a specific request was passed (user intended to edit that side), keep reason/time focused
            if (request) {
                setReason(request.reason)
            } else {
                setReason('')
            }

            // Set partnerRequest to the opposite pending request if present (backwards-compatible)
            const partner = request?.entry_type === 'CHECK_IN' ? session.checkOut : session.checkIn
            if (partner && partner.status === 'PENDING') {
                setPartnerRequest(partner)
            } else {
                setPartnerRequest(null)
            }

            setFormError(null)
            setFieldErrors({})
            return
        }

        if (request) {
            setDate(attendancePickerDate(request.date_of_entry))
            const proposedTime = recordedAttendanceTime(request.proposed_time)
            // Populate only the relevant side for single-entry edits
            if (request.entry_type === 'CHECK_IN') {
                setCheckInTime(proposedTime)
                setCheckOutTime('')
            } else {
                setCheckOutTime(proposedTime)
                setCheckInTime('')
            }
            setReason(request.reason)
            setFormError(null)
            setFieldErrors({})
        }
    }, [request, session])

    // Fetch existing events and other pending requests when date changes
    useEffect(() => {
        if (!date || !profile?.employee_id || !request) {
            setExistingEvents([])
            setOtherPendingRequests([])
            setConflictWarnings([])
            return
        }

        const fetchData = async () => {
            setIsLoadingEvents(true)
            setConflictWarnings([])
            const dateStr = format(date, 'yyyy-MM-dd')

            // Fetch existing attendance events
            const { data: eventsData } = await supabase
                .from('AttendanceEvents')
                .select('event_id, event_type, event_timestamp')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${dateStr}T00:00:00`)
                .lt('event_timestamp', `${dateStr}T23:59:59`)
                .order('event_timestamp', { ascending: true })

            // Fetch other pending requests for this date (excluding current request)
            const { data: pendingData } = await supabase
                .from('MissingEntryRequests')
                .select('request_id, entry_type, proposed_time, status')
                .eq('employee_id', profile.employee_id)
                .eq('date_of_entry', dateStr)
                .eq('status', 'PENDING')
                .neq('request_id', request.request_id)
                .order('proposed_time', { ascending: true })

            if (eventsData) setExistingEvents(eventsData)
            if (pendingData) {
                setOtherPendingRequests(pendingData)

                const warnings: string[] = []
                const pendingCheckIns = pendingData.filter(r => r.entry_type === 'CHECK_IN')
                const pendingCheckOuts = pendingData.filter(r => r.entry_type === 'CHECK_OUT')

                if (pendingCheckIns.length > 0) {
                    warnings.push(`${pendingCheckIns.length} other pending CHECK_IN request(s) for this date`)
                }
                if (pendingCheckOuts.length > 0) {
                    warnings.push(`${pendingCheckOuts.length} other pending CHECK_OUT request(s) for this date`)
                }
                setConflictWarnings(warnings)

                // Detect a paired pending request (session partner) for the current request
                if (request) {
                    const partner = pendingData.find(r => r.entry_type !== request.entry_type)
                    if (partner) {
                        setPartnerRequest(partner)
                        // extract HH:mm from proposed_time
                        const pTime = partner.proposed_time ? recordedAttendanceTime(partner.proposed_time) : ''
                        setPartnerTime(pTime)
                    } else {
                        setPartnerRequest(null)
                        setPartnerTime('')
                    }
                }
            }

            setIsLoadingEvents(false)
        }

        fetchData()
    }, [date, profile?.employee_id, request, supabase])

    /**
     * Validate the edit against backend conflict rules (session-aware)
     */
    const validateEdit = (): string | null => {
        setFormError(null)
        setFieldErrors({})

        if (!request) return 'No request to edit'
        if (!date) {
            setFieldErrors(prev => ({ ...prev, date: 'Please select a date' }))
            return 'Please select a date'
        }

        // If editing a session, both times must be present; otherwise ensure the relevant side has a time
        if (session) {
            if (!checkInTime || !checkOutTime) {
                setFieldErrors(prev => ({ ...prev, time: 'Please select both check-in and check-out times for session edits' }))
                return 'Please select both check-in and check-out times for session edits'
            }
        } else {
            if (request.entry_type === 'CHECK_IN' && !checkInTime) {
                setFieldErrors(prev => ({ ...prev, time: 'Please select a time' }))
                return 'Please select a time'
            }
            if (request.entry_type === 'CHECK_OUT' && !checkOutTime) {
                setFieldErrors(prev => ({ ...prev, time: 'Please select a time' }))
                return 'Please select a time'
            }
        }

        if (!reason.trim()) {
            setFieldErrors(prev => ({ ...prev, reason: 'Please provide a reason' }))
            return 'Please provide a reason'
        }

        const dateStr = format(date, 'yyyy-MM-dd')
        // Use server time to prevent client-side time manipulation
        const now = getServerNow()
        const selectedDateTime = request.entry_type === 'CHECK_IN' ? attendanceInstant(`${dateStr}T${checkInTime}:00`) : attendanceInstant(`${dateStr}T${checkOutTime}:00`)
        const partnerDateTime = (partnerRequest || session)
            ? attendanceInstant(`${dateStr}T${request.entry_type === 'CHECK_IN' ? checkOutTime : checkInTime}:00`)
            : null

        if (selectedDateTime > now || (partnerDateTime && partnerDateTime > now)) {
            setFieldErrors(prev => ({ ...prev, time: 'Time cannot be in the future' }))
            return 'Time cannot be in the future'
        }

        // Validate date is within last 7 days (using server date)
        if (!sevenDaysAgo) return 'Attendance clock is loading. Try again.'
        if (date < sevenDaysAgo) {
            setFieldErrors(prev => ({ ...prev, date: 'Date must be within the last 7 days' }))
            return 'Date must be within the last 7 days'
        }

        // If editing a paired session, ensure ordering (check-in before check-out)
        if (partnerRequest || session) {
            // Use explicit check-in and check-out times for ordering
            const checkInTimeStr = `${dateStr} ${checkInTime}:00`
            const checkOutTimeStr = `${dateStr} ${checkOutTime}:00`

            const checkInDateTime = new Date(checkInTimeStr)
            const checkOutDateTime = new Date(checkOutTimeStr)

            if (checkOutDateTime <= checkInDateTime) {
                setFieldErrors(prev => ({ ...prev, time: 'Check-out must be after check-in' }))
                return 'Check-out must be after check-in'
            }

            // Build combined events (including our proposed session) to validate overlaps
            const normalizeTimestamp = (ts: string) => ts.replace('T', ' ').substring(0, 19)
            const allEvents = [
                ...existingEvents.map(e => ({ type: e.event_type, time: normalizeTimestamp(e.event_timestamp), source: 'approved' as const })),
                ...otherPendingRequests.map(r => ({ type: r.entry_type, time: normalizeTimestamp(r.proposed_time), source: 'pending' as const }))
            ].sort((a, b) => a.time.localeCompare(b.time))

            // Proposed session
            const proposedStart = checkInTimeStr
            const proposedEnd = checkOutTimeStr

            // Overlap detection with existing complete sessions
            for (let i = 0; i < allEvents.length; i++) {
                if (allEvents[i].type === 'CHECK_IN') {
                    const start = allEvents[i].time
                    const endEvent = allEvents.slice(i + 1).find(ev => ev.type === 'CHECK_OUT')
                    if (!endEvent) continue
                    const end = endEvent.time

                    const overlap = proposedStart < end && proposedEnd > start
                    // If overlap and it's not the same pair (we excluded current request earlier), it's invalid
                    if (overlap) {
                        const overlapStart = format(new Date(start.replace(' ', 'T')), 'h:mm a')
                        const overlapEnd = format(new Date(end.replace(' ', 'T')), 'h:mm a')
                        const msg = `Your session overlaps with existing session from ${overlapStart} to ${overlapEnd}. Choose different times.`
                        setFieldErrors(prev => ({ ...prev, time: msg }))
                        return msg
                    }
                }
            }

        } else {
            // Single entry edit: keep existing single-entry validation (checkout must be after previous check-in etc.)
            const dateStr = format(date, 'yyyy-MM-dd')
            const proposedTimestamp = request.entry_type === 'CHECK_IN' ? `${dateStr} ${checkInTime}:00` : `${dateStr} ${checkOutTime}:00`
            const normalizeTimestamp = (ts: string) => ts.replace('T', ' ').substring(0, 19)

            const allEvents = [
                ...existingEvents.map(e => ({ type: e.event_type, time: normalizeTimestamp(e.event_timestamp), source: 'approved' as const })),
                ...otherPendingRequests.map(r => ({ type: r.entry_type, time: normalizeTimestamp(r.proposed_time), source: 'pending' as const }))
            ].sort((a, b) => a.time.localeCompare(b.time))

            const eventBefore = allEvents.filter(e => e.time <= proposedTimestamp).pop()
            const eventAfter = allEvents.find(e => e.time > proposedTimestamp)

            if (request.entry_type === 'CHECK_IN') {
                if (eventBefore && eventBefore.type === 'CHECK_IN') {
                    const msg = eventBefore.source === 'pending'
                        ? 'Another pending CHECK_IN exists before this time. Wait for it to be processed first.'
                        : 'A CHECK_IN already exists before this time without a CHECK_OUT.'
                    setFieldErrors(prev => ({ ...prev, time: msg }))
                    return msg
                }
                if (eventAfter && eventAfter.type === 'CHECK_IN') {
                    const msg = eventAfter.source === 'pending'
                        ? 'Another pending CHECK_IN exists after this time. This would create duplicate check-ins.'
                        : 'A CHECK_IN already exists after this time. This would create duplicate check-ins.'
                    setFieldErrors(prev => ({ ...prev, time: msg }))
                    return msg
                }
            } else {
                if (!eventBefore) {
                    const msg = 'No CHECK_IN found before this time. A CHECK_IN must be approved first.'
                    setFieldErrors(prev => ({ ...prev, time: msg }))
                    return msg
                }
                if (eventBefore.type === 'CHECK_OUT') {
                    const msg = 'The event before this time is already a CHECK_OUT. A CHECK_IN is needed first.'
                    setFieldErrors(prev => ({ ...prev, time: msg }))
                    return msg
                }
                if (eventAfter && eventAfter.type === 'CHECK_OUT') {
                    const msg = eventAfter.source === 'pending'
                        ? 'Another pending CHECK_OUT exists after this time. This would create duplicate check-outs.'
                        : 'A CHECK_OUT already exists after this time. This would create duplicate check-outs.'
                    setFieldErrors(prev => ({ ...prev, time: msg }))
                    return msg
                }
            }
        }

        return null
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        const validationError = validateEdit()
        if (validationError) {
            setFormError(validationError)
            toast.error(validationError)
            return
        }

        if (!request || !date || !reason) return

        // Ensure the relevant times are present before submitting
        if (session) {
            if (!checkInTime || !checkOutTime) return
        } else {
            if (request.entry_type === 'CHECK_IN' && !checkInTime) return
            if (request.entry_type === 'CHECK_OUT' && !checkOutTime) return
        }

        const dateStr = format(date, 'yyyy-MM-dd')
        const proposedTime = request.entry_type === 'CHECK_IN' ? `${dateStr} ${checkInTime}:00` : `${dateStr} ${checkOutTime}:00`

        // If editing a session (passed via `session`), ensure it's still pending and update all pending requests in that session
        if (session) {
            const sessionStatus = (session.checkIn && session.checkIn.status === 'REJECTED') || (session.checkOut && session.checkOut.status === 'REJECTED')
                ? 'REJECTED'
                : ((session.checkIn && session.checkIn.status === 'PENDING') || (session.checkOut && session.checkOut.status === 'PENDING'))
                    ? 'PENDING' : 'APPROVED'

            if (sessionStatus !== 'PENDING') {
                const msg = 'This session cannot be edited because it is not pending.'
                setFormError(msg)
                toast.error(msg)
                return
            }

            // Use explicit check-in and check-out times from the form
            const checkInTimeStr = `${dateStr} ${checkInTime}:00`
            const checkOutTimeStr = `${dateStr} ${checkOutTime}:00`

            const updates: UpdateMissingEntryRequest[] = []
            if (session.checkIn && session.checkIn.status === 'PENDING') {
                updates.push({
                    request_id: session.checkIn.request_id,
                    date_of_entry: dateStr,
                    entry_type: 'CHECK_IN',
                    proposed_time: checkInTimeStr,
                    reason,
                })
            }
            if (session.checkOut && session.checkOut.status === 'PENDING') {
                updates.push({
                    request_id: session.checkOut.request_id,
                    date_of_entry: dateStr,
                    entry_type: 'CHECK_OUT',
                    proposed_time: checkOutTimeStr,
                    reason,
                })
            }

            if (updates.length === 0) {
                const msg = 'No pending requests in this session to update'
                setFormError(msg)
                toast.error(msg)
                return
            }

            const applyUpdates = async () => {
                for (const u of updates) {
                    await new Promise<void>((resolve, reject) => {
                        updateRequest(u, {
                            onSuccess: () => resolve(),
                            onError: (err: any) => reject(err)
                        })
                    })
                }
            }

            applyUpdates()
                .then(() => {
                    toast.success('Session requests updated')
                    onOpenChange(false)
                })
                .catch((err: any) => {
                    const msg = err?.message || 'Failed to update session requests'
                    setFormError(msg)
                    toast.error(msg)
                })
            return
        }

        // If partner exists, update both requests in sequence
        if (partnerRequest) {
            const partnerProposedTime = `${dateStr} ${partnerTime}:00`
            // Update current request
            updateRequest(
                {
                    request_id: request.request_id,
                    date_of_entry: dateStr,
                    entry_type: request.entry_type,
                    proposed_time: proposedTime,
                    reason,
                },
                {
                    onSuccess: () => {
                        // Update partner request next
                        updateRequest(
                            {
                                request_id: partnerRequest.request_id,
                                date_of_entry: dateStr,
                                entry_type: partnerRequest.entry_type,
                                proposed_time: partnerProposedTime,
                                reason,
                            },
                            {
                                onSuccess: () => {
                                    toast.success('Session requests updated')
                                    onOpenChange(false)
                                },
                                onError: (err: any) => {
                                    const msg = err?.message || 'Failed to update paired request'
                                    setFormError(msg)
                                    toast.error(msg)
                                }
                            }
                        )
                    },
                    onError: (err: any) => {
                        const msg = err?.message || 'Failed to update request'
                        setFormError(msg)
                        toast.error(msg)
                    }
                }
            )
            return
        }

        // Fallback single request update
        updateRequest(
            {
                request_id: request.request_id,
                date_of_entry: dateStr,
                entry_type: request.entry_type, // Type cannot be changed (part of session)
                proposed_time: proposedTime,
                reason,
            },
            {
                onSuccess: () => {
                    toast.success('Request updated')
                    onOpenChange(false)
                },
                onError: (err: any) => {
                    const msg = err?.message || 'Failed to update request'
                    setFormError(msg)
                    toast.error(msg)
                }
            }
        )
    }

    return (
        <Dialog open={open} onOpenChange={(isOpen) => onOpenChange(isOpen)}>
            <DialogContent
                className="sm:max-w-5xl max-h-[90dvh] flex flex-col"
                onCloseAutoFocus={restoreFocus ? event => {
                    event.preventDefault()
                    restoreFocus()
                } : undefined}
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-foreground">
                        <Clock3 className="h-5 w-5 text-primary" />
                        Edit Missing Entry Request
                    </DialogTitle>
                    <DialogDescription>
                        Update your missing entry request. You can only edit requests that are still pending.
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

                        {/* Date Selection */}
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
                            <p className="text-xs text-muted-foreground">Last 7 days only</p>
                        </div>

                        {/* Step 2: View Existing Entries */}
                        {date && !isLoadingEvents && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                    <Clock className="h-4 w-4 text-primary" />
                                    <h3 className="font-semibold text-foreground">Current Entries</h3>
                                </div>



                                <Card className="p-4 bg-gradient-to-br from-primary/10 to-blue-500/10 border-border/50">
                                    <div className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
                                        {date ? format(date, 'EEE, MMM d') : ''}
                                    </div>

                                    <div className="space-y-2">
                                        {existingEvents.length === 0 ? (
                                            <div className="rounded-xl p-4 bg-muted/50 border-2 border-dashed border-border text-center">
                                                <div className="text-sm text-muted-foreground italic">No attendance records for this date</div>
                                            </div>
                                        ) : (
                                            <>
                                                {(() => {
                                                    const sessions: Array<{ checkIn?: AttendanceEvent, checkOut?: AttendanceEvent }> = []
                                                    for (let i = 0; i < existingEvents.length; i++) {
                                                        const event = existingEvents[i]
                                                        if (event.event_type === 'CHECK_IN') {
                                                            const nextEvent = existingEvents[i + 1]
                                                            if (nextEvent?.event_type === 'CHECK_OUT') {
                                                                sessions.push({ checkIn: event, checkOut: nextEvent })
                                                                i++
                                                            } else {
                                                                sessions.push({ checkIn: event })
                                                            }
                                                        }
                                                    }

                                                    sessions.reverse()

                                                    return sessions.map((session, idx) => (
                                                        <div key={idx} className="rounded-xl p-2 bg-card border border-border/50">
                                                            <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Session {sessions.length - idx}</div>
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

                                <div className={cn(
                                    "rounded-xl p-3 border-l-4 text-sm transition-all",
                                    (partnerRequest || session) ? "bg-blue-500/10 border-l-blue-500 text-blue-400" : "bg-amber-500/10 border-l-amber-500 text-amber-400"
                                )}>
                                    <div className="font-semibold mb-1">
                                        {(partnerRequest || session) ? "Paired Session Edit" : "Single Entry Edit"}
                                    </div>
                                    <div className="text-xs opacity-80">
                                        {(partnerRequest || session) ? "Editing this session will also update the paired request(s)." : "Edit this single missing entry."}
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
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                                        <Clock3 className="h-4 w-4 text-primary" />
                                        <h3 className="font-semibold text-foreground">Proposed Times</h3>
                                    </div>

                                    <div className="space-y-4">
                                        {(partnerRequest || session) ? (
                                            // Show both times for session edit (editable only if that side is pending)
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-2">
                                                    <Label className="flex items-center gap-2 font-medium text-foreground">
                                                        <LogIn className="h-4 w-4 text-emerald-400" />
                                                        Check In Time
                                                        {session && session.checkIn && session.checkIn.status !== 'PENDING' && (
                                                            <span className="text-xs text-muted-foreground ml-2">(Read-only)</span>
                                                        )}
                                                    </Label>
                                                    <TimePicker
                                                        ariaLabel="Check-in time"
                                                        currentTime={serverTime === '—' ? undefined : serverTime}
                                                        value={checkInTime}
                                                        onChange={(v) => { setCheckInTime(v); setFieldErrors(prev => ({ ...prev, time: '' })); setFormError(null); }}
                                                        placeholder="HH:MM"
                                                        disabled={session ? !!(session.checkIn && session.checkIn.status !== 'PENDING') : (partnerRequest ? request?.entry_type !== 'CHECK_IN' : false)}
                                                    />
                                                    {fieldErrors.time && <p className="text-sm text-red-600 mt-1">{fieldErrors.time}</p>}
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="flex items-center gap-2 font-medium text-foreground">
                                                        <LogOut className="h-4 w-4 text-red-400" />
                                                        Check Out Time
                                                        {session && session.checkOut && session.checkOut.status !== 'PENDING' && (
                                                            <span className="text-xs text-muted-foreground ml-2">(Read-only)</span>
                                                        )}
                                                    </Label>
                                                    <TimePicker
                                                        ariaLabel="Check-out time"
                                                        currentTime={serverTime === '—' ? undefined : serverTime}
                                                        value={checkOutTime}
                                                        onChange={(v) => { setCheckOutTime(v); setFieldErrors(prev => ({ ...prev, time: '' })); setFormError(null); }}
                                                        placeholder="HH:MM"
                                                        disabled={session ? !!(session.checkOut && session.checkOut.status !== 'PENDING') : (partnerRequest ? request?.entry_type !== 'CHECK_OUT' : false)}
                                                    />
                                                    {fieldErrors.time && <p className="text-sm text-red-600 mt-1">{fieldErrors.time}</p>}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <Label className="flex items-center gap-2 font-medium text-foreground">
                                                    {request?.entry_type === 'CHECK_IN' ? (
                                                        <>
                                                            <LogIn className="h-4 w-4 text-emerald-400" />
                                                            Check In Time
                                                        </>
                                                    ) : (
                                                        <>
                                                            <LogOut className="h-4 w-4 text-red-400" />
                                                            Check Out Time
                                                        </>
                                                    )}
                                                </Label>
                                                <TimePicker
                                                    ariaLabel={request?.entry_type === 'CHECK_IN' ? 'Check-in time' : 'Check-out time'}
                                                    currentTime={serverTime === '—' ? undefined : serverTime}
                                                    value={request?.entry_type === 'CHECK_IN' ? checkInTime : checkOutTime}
                                                    onChange={(v) => {
                                                        if (request?.entry_type === 'CHECK_IN') setCheckInTime(v)
                                                        else setCheckOutTime(v)
                                                        setFieldErrors(prev => ({ ...prev, time: '' })); setFormError(null);
                                                    }}
                                                    placeholder="HH:MM"
                                                />
                                                {fieldErrors.time && <p className="text-sm text-red-600 mt-1">{fieldErrors.time}</p>}
                                            </div>
                                        )}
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
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isUpdating}>
                        Cancel
                    </Button>
                    {date && !isLoadingEvents && (
                        <Button
                            type="submit"
                            disabled={isUpdating || !date || !reason || (session ? (!checkInTime || !checkOutTime) : (request?.entry_type === 'CHECK_IN' ? !checkInTime : !checkOutTime))}
                            className="min-w-[140px] bg-blue-600 hover:bg-blue-700"
                            onClick={handleSubmit}
                        >
                            {isUpdating ? (
                                <span className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 animate-spin" />
                                    Saving...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4" />
                                    Save Changes
                                </span>
                            )}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
