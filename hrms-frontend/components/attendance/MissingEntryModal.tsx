'use client'

import { useState, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import { useMissingEntry } from '@/hooks/useMissingEntry'
import { useAuth } from '@/contexts/AuthContext'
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
import { Clock, LogIn, LogOut, AlertCircle, CheckCircle2, Calendar, Clock3 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'

interface AttendanceEvent {
    event_id: number
    event_type: 'CHECK_IN' | 'CHECK_OUT'
    event_timestamp: string
}

type RequestMode = 'full_session' | 'checkout_only'

export function MissingEntryModal() {
    const [open, setOpen] = useState(false)
    const { submitRequest, isSubmitting } = useMissingEntry()
    const { profile } = useAuth()
    const supabase = createClient()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [checkInTime, setCheckInTime] = useState('')
    const [checkOutTime, setCheckOutTime] = useState('')
    const [reason, setReason] = useState('')
    
    // Existing attendance data for selected date
    const [existingEvents, setExistingEvents] = useState<AttendanceEvent[]>([])
    const [isLoadingEvents, setIsLoadingEvents] = useState(false)
    const [requestMode, setRequestMode] = useState<RequestMode>('full_session')

    const sevenDaysAgo = subDays(new Date(), 7)
    const today = new Date()

    // Fetch existing attendance events when date changes
    useEffect(() => {
        if (!date || !profile?.employee_id) {
            setExistingEvents([])
            setRequestMode('full_session')
            return
        }

        const fetchEvents = async () => {
            setIsLoadingEvents(true)
            const dateStr = format(date, 'yyyy-MM-dd')
            
            const { data, error } = await supabase
                .from('AttendanceEvents')
                .select('event_id, event_type, event_timestamp')
                .eq('employee_id', profile.employee_id)
                .gte('event_timestamp', `${dateStr}T00:00:00`)
                .lt('event_timestamp', `${dateStr}T23:59:59`)
                .order('event_timestamp', { ascending: true })

            if (!error && data) {
                setExistingEvents(data)
                
                // Determine mode based on existing events
                // Only checkout_only if the LAST event is a CHECK_IN without matching CHECK_OUT
                const lastEvent = data[data.length - 1]
                
                if (lastEvent && lastEvent.event_type === 'CHECK_IN') {
                    // Dangling check-in - needs checkout only
                    setRequestMode('checkout_only')
                    setCheckInTime(format(new Date(lastEvent.event_timestamp), 'HH:mm'))
                } else {
                    // Either no events, or last event is CHECK_OUT (complete sessions)
                    // User can add a new full session
                    setRequestMode('full_session')
                    setCheckInTime('')
                }
                setCheckOutTime('')
            }
            setIsLoadingEvents(false)
        }

        fetchEvents()
    }, [date, profile?.employee_id, supabase])

    const resetForm = () => {
        setDate(undefined)
        setCheckInTime('')
        setCheckOutTime('')
        setReason('')
        setExistingEvents([])
        setRequestMode('full_session')
    }

    const validateTimes = (): string | null => {
        if (!date) return 'Please select a date'
        
        const dateStr = format(date, 'yyyy-MM-dd')
        const now = new Date()

        // Validate date is within last 7 days
        const sevenDaysAgoCheck = new Date()
        sevenDaysAgoCheck.setDate(sevenDaysAgoCheck.getDate() - 7)
        sevenDaysAgoCheck.setHours(0, 0, 0, 0)
        if (date < sevenDaysAgoCheck) {
            return 'Requests can only be submitted for dates within the last 7 days'
        }

        if (requestMode === 'full_session') {
            if (!checkInTime) return 'Please select check-in time'
            if (!checkOutTime) return 'Please select check-out time'
            
            const checkInDateTime = new Date(`${dateStr}T${checkInTime}`)
            const checkOutDateTime = new Date(`${dateStr}T${checkOutTime}`)
            
            if (checkInDateTime > now) return 'Check-in time cannot be in the future'
            if (checkOutDateTime > now) return 'Check-out time cannot be in the future'
            if (checkOutDateTime <= checkInDateTime) return 'Check-out must be after check-in'
        } else {
            if (!checkOutTime) return 'Please select check-out time'
            
            const checkOutDateTime = new Date(`${dateStr}T${checkOutTime}`)
            if (checkOutDateTime > now) return 'Check-out time cannot be in the future'
            
            // Ensure checkout is after the dangling check-in (last event)
            if (existingEvents.length > 0) {
                const lastCheckIn = existingEvents[existingEvents.length - 1]
                const lastCheckInTime = new Date(lastCheckIn.event_timestamp)
                if (checkOutDateTime <= lastCheckInTime) {
                    return `Check-out must be after the check-in at ${format(lastCheckInTime, 'h:mm a')}`
                }
            }
        }

        if (!reason.trim()) return 'Please provide a reason'
        
        return null
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const validationError = validateTimes()
        if (validationError) {
            alert(validationError)
            return
        }

        const dateStr = format(date!, 'yyyy-MM-dd')

        // Submit requests based on mode
        if (requestMode === 'full_session') {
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
                        onError: () => reject(),
                    }
                )
            })

            // Submit check-out request
            submitRequest(
                {
                    date_of_entry: dateStr,
                    entry_type: 'CHECK_OUT',
                    proposed_time: `${dateStr} ${checkOutTime}:00`,
                    reason,
                },
                {
                    onSuccess: () => {
                        setOpen(false)
                        resetForm()
                    },
                }
            )
        } else {
            // Only checkout needed
            submitRequest(
                {
                    date_of_entry: dateStr,
                    entry_type: 'CHECK_OUT',
                    proposed_time: `${dateStr} ${checkOutTime}:00`,
                    reason,
                },
                {
                    onSuccess: () => {
                        setOpen(false)
                        resetForm()
                    },
                }
            )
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
            if (!isOpen) resetForm()
        }}>
            <DialogTrigger asChild>
                <Button variant="outline">Request Missing Entry</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-5xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock3 className="h-5 w-5 text-blue-600" />
                        Request Missing Session
                    </DialogTitle>
                    <DialogDescription>
                        Report a missed check-in or check-out. Select a date to view your existing entries and submit corrections.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-8 py-4 overflow-y-auto flex-1">
                    {/* LEFT COLUMN: Date & Review */}
                    <div className="space-y-6 border-r border-slate-200 pr-8">
                        {/* Step 1: Date Selection */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 pb-2 border-b">
                                <Calendar className="h-4 w-4 text-blue-600" />
                                <h3 className="font-semibold text-slate-900">Select Date</h3>
                            </div>
                            <DatePicker
                                value={date}
                                onChange={setDate}
                                placeholder="Select date"
                                minDate={sevenDaysAgo}
                                maxDate={today}
                            />
                            <p className="text-xs text-slate-500">
                                Last 7 days only
                            </p>
                        </div>

                        {/* Step 2: View Existing Entries */}
                        {date && !isLoadingEvents && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 pb-2 border-b">
                                    <Clock className="h-4 w-4 text-blue-600" />
                                    <h3 className="font-semibold text-slate-900">Current Entries</h3>
                                </div>
                                
                                <Card className="p-4 bg-gradient-to-br from-blue-50 to-slate-50 border-slate-200">
                                    <div className="text-xs font-medium text-slate-600 mb-3 uppercase tracking-wide">
                                        {format(date, 'EEE, MMM d')}
                                    </div>
                                    
                                    <div className="space-y-2">
                                        {existingEvents.length === 0 ? (
                                            <div className="rounded-lg p-4 bg-slate-50 border-2 border-dashed border-slate-300 text-center">
                                                <div className="text-sm text-slate-500 italic">No attendance records for this date</div>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Group events into sessions */}
                                                {(() => {
                                                    const sessions: Array<{checkIn?: AttendanceEvent, checkOut?: AttendanceEvent}> = []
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
                                                        <div key={idx} className="rounded-lg p-2 bg-white border border-slate-200">
                                                            <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                                                                Session {sessions.length - idx}
                                                            </div>
                                                            <div className="flex items-center justify-between text-xs">
                                                                <div className="flex items-center gap-1.5">
                                                                    <LogIn className="h-3 w-3 text-green-600" />
                                                                    <span className="font-semibold text-green-700">
                                                                        {session.checkIn && format(new Date(session.checkIn.event_timestamp), 'h:mm a')}
                                                                    </span>
                                                                </div>
                                                                <span className="text-slate-400">→</span>
                                                                <div className="flex items-center gap-1.5">
                                                                    <LogOut className="h-3 w-3 text-red-600" />
                                                                    <span className="font-semibold text-red-700">
                                                                        {session.checkOut 
                                                                            ? format(new Date(session.checkOut.event_timestamp), 'h:mm a')
                                                                            : <span className="italic text-slate-400">Pending</span>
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
                                    "rounded-lg p-3 border-l-4 text-sm transition-all",
                                    requestMode === 'full_session' 
                                        ? "bg-blue-50 border-l-blue-500 text-blue-700" 
                                        : "bg-amber-50 border-l-amber-500 text-amber-700"
                                )}>
                                    <div className="font-semibold mb-1">
                                        {requestMode === 'full_session' 
                                            ? "📋 New Session Mode"
                                            : "📋 Checkout Only Mode"}
                                    </div>
                                    <div className="text-xs">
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
                    <div className="space-y-6 pl-8">
                        {date && !isLoadingEvents && (
                            <>
                                {/* Step 3: Provide Times */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b">
                                        <Clock3 className="h-4 w-4 text-blue-600" />
                                        <h3 className="font-semibold text-slate-900">Proposed Times</h3>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Check-in Time Input */}
                                        {requestMode === 'full_session' ? (
                                            <div className="space-y-2">
                                                <Label className="flex items-center gap-2 font-medium text-slate-900">
                                                    <LogIn className="h-4 w-4 text-green-600" />
                                                    Check In Time
                                                </Label>
                                                <TimePicker
                                                    value={checkInTime}
                                                    onChange={setCheckInTime}
                                                    placeholder="HH:MM"
                                                />
                                            </div>
                                        ) : (
                                            <div className="rounded-lg bg-green-50 border border-green-200 p-4">
                                                <Label className="flex items-center gap-2 font-medium text-slate-900 mb-2">
                                                    <LogIn className="h-4 w-4 text-green-600" />
                                                    Existing Check In
                                                </Label>
                                                <div className="text-lg font-bold text-green-700 text-center bg-white rounded p-3">
                                                    {checkInTime}
                                                </div>
                                            </div>
                                        )}

                                        {/* Check-out Time Input */}
                                        <div className="space-y-2">
                                            <Label className="flex items-center gap-2 font-medium text-slate-900">
                                                <LogOut className="h-4 w-4 text-red-600" />
                                                Check Out Time
                                            </Label>
                                            <TimePicker
                                                value={checkOutTime}
                                                onChange={setCheckOutTime}
                                                placeholder="HH:MM"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Step 4: Reason */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b">
                                        <AlertCircle className="h-4 w-4 text-blue-600" />
                                        <h3 className="font-semibold text-slate-900">Reason</h3>
                                    </div>
                                    <Textarea
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="Why was this entry missed? (e.g., forgot to clock in/out, system issue, network problem, etc.)"
                                        className="min-h-[100px] resize-none"
                                        required
                                    />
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
