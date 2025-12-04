'use client'

import { useState, useEffect, useMemo } from 'react'
import { format, subDays, startOfDay } from 'date-fns'
import { useMissingEntry } from '@/hooks/useMissingEntry'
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { TimePicker } from '@/components/ui/time-picker'

interface EditMissingEntryModalProps {
    request: MyMissingEntryRequest | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function EditMissingEntryModal({ request, open, onOpenChange }: EditMissingEntryModalProps) {
    const { updateRequest, isUpdating } = useMissingEntry()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [time, setTime] = useState('')
    const [type, setType] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN')
    const [reason, setReason] = useState('')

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
            // Extract time from proposed_time (format: "YYYY-MM-DD HH:MM:SS" or ISO)
            const proposedDate = new Date(request.proposed_time)
            setTime(format(proposedDate, 'HH:mm'))
            setType(request.entry_type)
            setReason(request.reason)
        }
    }, [request])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!request || !date || !time || !reason) {
            return
        }

        const dateStr = format(date, 'yyyy-MM-dd')

        // Validate date is not in the future
        const selectedDate = new Date(`${dateStr}T${time}`)
        if (selectedDate > new Date()) {
            alert('Cannot request entry for future date/time')
            return
        }

        // Validate date is within last 7 days
        const sevenDaysAgoCheck = new Date()
        sevenDaysAgoCheck.setDate(sevenDaysAgoCheck.getDate() - 7)
        sevenDaysAgoCheck.setHours(0, 0, 0, 0)
        if (date < sevenDaysAgoCheck) {
            alert('Missing entry requests can only be submitted for dates within the last 7 days')
            return
        }

        // Format as local timestamp string (YYYY-MM-DD HH:MM:SS)
        const proposedTime = `${dateStr} ${time}:00`

        updateRequest(
            {
                request_id: request.request_id,
                date_of_entry: dateStr,
                entry_type: type,
                proposed_time: proposedTime,
                reason,
            },
            {
                onSuccess: () => {
                    onOpenChange(false)
                },
            }
        )
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Edit Missing Entry Request</DialogTitle>
                    <DialogDescription>
                        Update your missing entry request. You can only edit requests that are still pending.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Entry Type</Label>
                        <Select 
                            value={type}
                            onValueChange={(val) => setType(val as 'CHECK_IN' | 'CHECK_OUT')}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="CHECK_IN">
                                    <span className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-green-500" />
                                        Check In
                                    </span>
                                </SelectItem>
                                <SelectItem value="CHECK_OUT">
                                    <span className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-red-500" />
                                        Check Out
                                    </span>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Date</Label>
                            <DatePicker
                                value={date}
                                onChange={setDate}
                                placeholder="Select date"
                                minDate={sevenDaysAgo}
                                maxDate={today}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Time</Label>
                            <TimePicker
                                value={time}
                                onChange={setTime}
                                placeholder="Select time"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Reason</Label>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Why was this entry missed?"
                            className="min-h-[80px]"
                            required
                        />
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
                        <Button type="submit" disabled={isUpdating || !date || !time || !reason}>
                            {isUpdating ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
