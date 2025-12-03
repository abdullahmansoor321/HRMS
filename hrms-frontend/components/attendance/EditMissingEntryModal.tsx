'use client'

import { useState, useEffect } from 'react'
import { useMissingEntry, type UpdateMissingEntryRequest } from '@/hooks/useMissingEntry'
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
import { format } from 'date-fns'

interface EditMissingEntryModalProps {
    request: MyMissingEntryRequest | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function EditMissingEntryModal({ request, open, onOpenChange }: EditMissingEntryModalProps) {
    const { updateRequest, isUpdating } = useMissingEntry()

    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [type, setType] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN')
    const [reason, setReason] = useState('')

    // Populate form when request changes
    useEffect(() => {
        if (request) {
            setDate(request.date_of_entry)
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

        // Validate date is not in the future
        const selectedDate = new Date(`${date}T${time}`)
        if (selectedDate > new Date()) {
            alert('Cannot request entry for future date/time')
            return
        }

        // Format as local timestamp string (YYYY-MM-DD HH:MM:SS)
        const proposedTime = `${date} ${time}:00`

        updateRequest(
            {
                request_id: request.request_id,
                date_of_entry: date,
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
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Missing Entry Request</DialogTitle>
                    <DialogDescription>
                        Update your missing entry request. You can only edit requests that are still pending.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-type" className="text-right">
                            Type
                        </Label>
                        <Select 
                            value={type}
                            onValueChange={(val) => setType(val as 'CHECK_IN' | 'CHECK_OUT')}
                        >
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
                        <Label htmlFor="edit-date" className="text-right">
                            Date
                        </Label>
                        <Input
                            id="edit-date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            max={new Date().toISOString().split('T')[0]}
                            className="col-span-3"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-time" className="text-right">
                            Time
                        </Label>
                        <Input
                            id="edit-time"
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="col-span-3"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-reason" className="text-right">
                            Reason
                        </Label>
                        <Textarea
                            id="edit-reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="col-span-3"
                            placeholder="Why was this entry missed?"
                            required
                        />
                    </div>
                    <DialogFooter>
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => onOpenChange(false)}
                            disabled={isUpdating}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isUpdating}>
                            {isUpdating ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
