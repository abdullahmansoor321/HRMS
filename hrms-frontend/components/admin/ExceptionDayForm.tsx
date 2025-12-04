'use client'

import { useState, useEffect, useMemo } from 'react'
import { useExceptionDays } from '@/hooks/useExceptionDays'
import { format, parse } from 'date-fns'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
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
import { ExceptionDay } from '@/hooks/useExceptionDays'

interface ExceptionDayFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    exceptionDay?: ExceptionDay | null
}

export function ExceptionDayForm({ open, onOpenChange, exceptionDay }: ExceptionDayFormProps) {
    const { createException, updateException } = useExceptionDays()

    const initialFormData = useMemo(() => {
        if (exceptionDay) {
            return {
                event_date: exceptionDay.event_date,
                day_type: exceptionDay.day_type,
                description: exceptionDay.description || '',
            }
        }
        return {
            event_date: '',
            day_type: 'HOLIDAY' as 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY',
            description: '',
        }
    }, [exceptionDay])

    const [formData, setFormData] = useState(initialFormData)
    const [dateError, setDateError] = useState('')

    // Reset form when dialog opens/closes or exception day changes
    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.event_date) {
            setDateError('Please select a date for the exception day')
            return
        }
        setDateError('')
        const payload = {
            event_date: formData.event_date,
            day_type: formData.day_type,
            description: formData.description || undefined,
        }

        if (exceptionDay) {
            await updateException.mutateAsync({
                exception_id: exceptionDay.exception_id,
                ...payload,
            })
        } else {
            await createException.mutateAsync(payload)
        }

        onOpenChange(false)
    }

    const isLoading = createException.isPending || updateException.isPending

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{exceptionDay ? 'Edit Exception Day' : 'Add Exception Day'}</DialogTitle>
                    <DialogDescription>
                        {exceptionDay
                            ? 'Update exception day information.'
                            : 'Add a holiday, weekend, or other non-working day to the calendar.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="event_date">Date *</Label>
                        <DatePicker
                            value={formData.event_date ? parse(formData.event_date, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => {
                                setFormData({ ...formData, event_date: date ? format(date, 'yyyy-MM-dd') : '' })
                                if (date) setDateError('')
                            }}
                            placeholder="Select date"
                        />
                        {dateError && <p className="text-xs text-red-600 mt-1">{dateError}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="day_type">Type *</Label>
                        <Select
                            value={formData.day_type}
                            onValueChange={(value) =>
                                setFormData({
                                    ...formData,
                                    day_type: value as 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY',
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="HOLIDAY">Holiday</SelectItem>
                                <SelectItem value="WEEKEND">Weekend</SelectItem>
                                <SelectItem value="OFF_DAY">Off Day</SelectItem>
                                <SelectItem value="HALF_DAY">Half Day</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description (Optional)</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="e.g., Christmas, New Year's Day"
                            rows={3}
                        />
                    </div>

                        <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading || !formData.event_date}>
                            {isLoading ? 'Saving...' : exceptionDay ? 'Update' : 'Add Exception Day'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
