'use client'

import { useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

export function MissingEntryModal() {
    const [open, setOpen] = useState(false)
    const { submitRequest, isSubmitting } = useMissingEntry()

    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [type, setType] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN')
    const [reason, setReason] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!date || !time || !reason) {
            return
        }

        // Validate date is not in the future
        const selectedDate = new Date(`${date}T${time}`)
        if (selectedDate > new Date()) {
            alert('Cannot request entry for future date/time')
            return
        }

        // Format as local timestamp string (YYYY-MM-DD HH:MM:SS)
        // Don't use toISOString() as that converts to UTC
        const proposedTime = `${date} ${time}:00`

        submitRequest(
            {
                date_of_entry: date,
                entry_type: type,
                proposed_time: proposedTime,
                reason,
            },
            {
                onSuccess: () => {
                    setOpen(false)
                    // Reset form
                    setDate('')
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
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Request Missing Entry</DialogTitle>
                    <DialogDescription>
                        Submit a request for a missed check-in or check-out. Your approver will review this.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="type" className="text-right">
                            Type
                        </Label>
                        <Select onValueChange={(val) => setType(val as 'CHECK_IN' | 'CHECK_OUT')} defaultValue={type}>
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="CHECK_IN">Check In</SelectItem>
                                <SelectItem value="CHECK_OUT">Check Out</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="date" className="text-right">
                            Date
                        </Label>
                        <Input
                            id="date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            max={new Date().toISOString().split('T')[0]}
                            className="col-span-3"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="time" className="text-right">
                            Time
                        </Label>
                        <Input
                            id="time"
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="col-span-3"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="reason" className="text-right">
                            Reason
                        </Label>
                        <Textarea
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="col-span-3"
                            placeholder="Why was this entry missed?"
                            required
                        />
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : 'Submit Request'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
