'use client'

import { useState } from 'react'
import { format, subDays } from 'date-fns'
import { useMissingEntry } from '@/hooks/useMissingEntry'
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { TimePicker } from '@/components/ui/time-picker'

export function MissingEntryModal() {
    const [open, setOpen] = useState(false)
    const { submitRequest, isSubmitting } = useMissingEntry()

    const [date, setDate] = useState<Date | undefined>(undefined)
    const [time, setTime] = useState('')
    const [type, setType] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN')
    const [reason, setReason] = useState('')

    const sevenDaysAgo = subDays(new Date(), 7)
    const today = new Date()

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!date || !time || !reason) {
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

        submitRequest(
            {
                date_of_entry: dateStr,
                entry_type: type,
                proposed_time: proposedTime,
                reason,
            },
            {
                onSuccess: () => {
                    setOpen(false)
                    // Reset form
                    setDate(undefined)
                    setTime('')
                    setReason('')
                    setType('CHECK_IN')
                },
            }
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">Request Missing Entry</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Request Missing Entry</DialogTitle>
                    <DialogDescription>
                        Submit a request for a missed check-in or check-out. Your approver will review this.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Entry Type</Label>
                        <Select onValueChange={(val) => setType(val as 'CHECK_IN' | 'CHECK_OUT')} defaultValue={type}>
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
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting || !date || !time || !reason}>
                            {isSubmitting ? 'Submitting...' : 'Submit Request'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
