'use client'

import { useState, useEffect, useMemo } from 'react'
import { format, subDays, startOfDay } from 'date-fns'
import { useMissingEntry } from '@/hooks/useMissingEntry'
import { useAuth } from '@/contexts/AuthContext'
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
import { AlertCircle, ShieldAlert } from 'lucide-react'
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
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function EditMissingEntryModal({ request, open, onOpenChange }: EditMissingEntryModalProps) {
    const { updateRequest, isUpdating } = useMissingEntry()
    const { profile } = useAuth()
    const supabase = createClient()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [time, setTime] = useState('')
    const [reason, setReason] = useState('')

    // For conflict detection
    const [existingEvents, setExistingEvents] = useState<AttendanceEvent[]>([])
    const [otherPendingRequests, setOtherPendingRequests] = useState<PendingRequest[]>([])
    const [isLoadingEvents, setIsLoadingEvents] = useState(false)

    // Error state
    const [formError, setFormError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [conflictWarnings, setConflictWarnings] = useState<string[]>([])

    // Compute date boundaries once, normalized to midnight to prevent boundary bugs
    const { today, sevenDaysAgo } = useMemo(() => {
        const todayNormalized = startOfDay(new Date())
        const sevenDaysAgoNormalized = startOfDay(subDays(todayNormalized, 7))
        return {
            today: todayNormalized,
            sevenDaysAgo: sevenDaysAgoNormalized,
        }
    }, [])

    // Populate form when request changes
    useEffect(() => {
        if (request) {
            setDate(new Date(request.date_of_entry))
            const proposedDate = new Date(request.proposed_time)
            setTime(format(proposedDate, 'HH:mm'))
            setReason(request.reason)
            setFormError(null)
            setFieldErrors({})
        }
    }, [request])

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
            }

            setIsLoadingEvents(false)
        }

        fetchData()
    }, [date, profile?.employee_id, request, supabase])

    /**
     * Validate the edit against backend conflict rules
     */
    const validateEdit = (): string | null => {
        setFormError(null)
        setFieldErrors({})

        if (!request) return 'No request to edit'
        if (!date) {
            setFieldErrors(prev => ({ ...prev, date: 'Please select a date' }))
            return 'Please select a date'
        }
        if (!time) {
            setFieldErrors(prev => ({ ...prev, time: 'Please select a time' }))
            return 'Please select a time'
        }
        if (!reason.trim()) {
            setFieldErrors(prev => ({ ...prev, reason: 'Please provide a reason' }))
            return 'Please provide a reason'
        }

        const dateStr = format(date, 'yyyy-MM-dd')
        const now = new Date()
        const selectedDateTime = new Date(`${dateStr}T${time}`)

        if (selectedDateTime > now) {
            setFieldErrors(prev => ({ ...prev, time: 'Time cannot be in the future' }))
            return 'Time cannot be in the future'
        }

        const sevenDaysAgoCheck = new Date()
        sevenDaysAgoCheck.setDate(sevenDaysAgoCheck.getDate() - 7)
        sevenDaysAgoCheck.setHours(0, 0, 0, 0)
        if (date < sevenDaysAgoCheck) {
            setFieldErrors(prev => ({ ...prev, date: 'Date must be within the last 7 days' }))
            return 'Date must be within the last 7 days'
        }

        // === BACKEND-MATCHING CONFLICT DETECTION ===
        const proposedTimestamp = `${dateStr} ${time}:00`

        // Normalize timestamp format: convert ISO format (T) to space-separated format
        const normalizeTimestamp = (ts: string) => ts.replace('T', ' ').substring(0, 19)

        const allEvents = [
            ...existingEvents.map(e => ({
                type: e.event_type,
                time: normalizeTimestamp(e.event_timestamp),
                source: 'approved' as const
            })),
            ...otherPendingRequests.map(r => ({
                type: r.entry_type,
                time: normalizeTimestamp(r.proposed_time),
                source: 'pending' as const
            }))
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

        if (!request || !date || !time || !reason) return

        const dateStr = format(date, 'yyyy-MM-dd')
        const proposedTime = `${dateStr} ${time}:00`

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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Missing Entry Request</DialogTitle>
                    <DialogDescription>
                        Update your missing entry request. You can only edit requests that are still pending.
                    </DialogDescription>
                </DialogHeader>

                {/* Form Error */}
                {formError && (
                    <Card className="p-3 bg-red-50 border-red-200">
                        <div className="flex items-center gap-2 text-red-800">
                            <AlertCircle className="h-4 w-4" />
                            <span className="text-sm font-medium">{formError}</span>
                        </div>
                    </Card>
                )}

                {/* Conflict Warnings */}
                {conflictWarnings.length > 0 && (
                    <Card className="p-3 bg-amber-50 border-amber-200">
                        <div className="flex items-start gap-2">
                            <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                            <div className="space-y-1">
                                <div className="text-sm font-medium text-amber-800">Other Pending Requests</div>
                                {conflictWarnings.map((warning, idx) => (
                                    <div key={idx} className="text-xs text-amber-700">{warning}</div>
                                ))}
                            </div>
                        </div>
                    </Card>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    {/* Entry Type (Read-only - part of session) */}
                    <div className="space-y-2">
                        <Label>Entry Type</Label>
                        <div className="flex items-center gap-2 p-3 bg-slate-100 rounded-md border">
                            <span className={`h-2 w-2 rounded-full ${request?.entry_type === 'CHECK_IN' ? 'bg-green-500' : 'bg-red-500'}`} />
                            <span className="font-medium">
                                {request?.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'}
                            </span>
                            <span className="text-xs text-slate-500 ml-auto">(Cannot be changed)</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Date</Label>
                            <DatePicker
                                value={date}
                                onChange={(d) => { setDate(d); setFieldErrors(prev => ({ ...prev, date: '' })); setFormError(null); }}
                                placeholder="Select date"
                                minDate={sevenDaysAgo}
                                maxDate={today}
                            />
                            {fieldErrors.date && <p className="text-xs text-red-600">{fieldErrors.date}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Time</Label>
                            <TimePicker
                                value={time}
                                onChange={(t) => { setTime(t); setFieldErrors(prev => ({ ...prev, time: '' })); setFormError(null); }}
                                placeholder="Select time"
                            />
                            {fieldErrors.time && <p className="text-xs text-red-600">{fieldErrors.time}</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                            value={reason}
                            onChange={(e) => { setReason(e.target.value); setFieldErrors(prev => ({ ...prev, reason: '' })); setFormError(null); }}
                            placeholder="Why was this entry missed?"
                            className="min-h-[80px]"
                            required
                        />
                        {fieldErrors.reason && <p className="text-xs text-red-600">{fieldErrors.reason}</p>}
                    </div>

                    <DialogFooter className="pt-4">
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => onOpenChange(false)}
                            disabled={isUpdating}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isUpdating || isLoadingEvents || !date || !time || !reason}>
                            {isUpdating ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
