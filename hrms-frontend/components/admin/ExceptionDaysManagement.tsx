'use client'

import { useState } from 'react'
import { useExceptionDays, ExceptionDay } from '@/hooks/useExceptionDays'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ExceptionDayForm } from './ExceptionDayForm'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Calendar, Plus, Edit, Trash2 } from 'lucide-react'
import { format } from 'date-fns'

const exceptionTypeColors = {
    HOLIDAY: 'bg-red-100 text-red-700 border-red-200',
    WEEKEND: 'bg-blue-100 text-blue-700 border-blue-200',
    OFF_DAY: 'bg-gray-100 text-gray-700 border-gray-200',
    HALF_DAY: 'bg-yellow-100 text-yellow-700 border-yellow-200',
}

const exceptionTypeLabels = {
    HOLIDAY: 'Holiday',
    WEEKEND: 'Weekend',
    OFF_DAY: 'Off Day',
    HALF_DAY: 'Half Day',
}

export function ExceptionDaysManagement() {
    const { exceptionDays, isLoading, error, deleteException } = useExceptionDays()
    const [formOpen, setFormOpen] = useState(false)
    const [editingException, setEditingException] = useState<ExceptionDay | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        exception: ExceptionDay | null
    }>({ open: false, exception: null })

    const handleEdit = (exception: ExceptionDay) => {
        setEditingException(exception)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingException(null)
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.exception) {
            await deleteException.mutateAsync(deleteDialog.exception.exception_id)
            setDeleteDialog({ open: false, exception: null })
        }
    }

    const formatDate = (dateStr: string) => {
        return format(new Date(dateStr), 'MMM dd, yyyy (EEEE)')
    }

    const groupByMonth = (days: ExceptionDay[]) => {
        const grouped = new Map<string, ExceptionDay[]>()
        days.forEach((day) => {
            const monthYear = format(new Date(day.event_date), 'MMMM yyyy')
            if (!grouped.has(monthYear)) {
                grouped.set(monthYear, [])
            }
            grouped.get(monthYear)!.push(day)
        })
        return grouped
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Exception Days Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">
                            Failed to load exception days. Please check your permissions and try again.
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Exception Days Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const groupedDays: Map<string, ExceptionDay[]> = exceptionDays ? groupByMonth(exceptionDays) : new Map()

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Exception Days Management</CardTitle>
                            <CardDescription>
                                Manage holidays, weekends, and other non-working days ({exceptionDays?.length || 0} total)
                            </CardDescription>
                            <p className="text-xs text-blue-600 mt-1">
                                ℹ️ Note: Saturday and Sunday are automatically treated as weekends by the system.
                            </p>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Exception Day
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {exceptionDays && exceptionDays.length > 0 ? (
                        <div className="space-y-6">
                            {Array.from(groupedDays.entries()).map(([monthYear, days]) => (
                                <div key={monthYear}>
                                    <h3 className="text-sm font-medium text-gray-700 mb-3">{monthYear}</h3>
                                    <div className="space-y-2">
                                        {days.map((exception) => (
                                            <div
                                                key={exception.exception_id}
                                                className="flex items-center justify-between p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                                            >
                                                <div className="flex items-start gap-3 flex-1">
                                                    <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <p className="font-medium text-gray-900">
                                                                {formatDate(exception.event_date)}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className={exceptionTypeColors[exception.day_type]}
                                                            >
                                                                {exceptionTypeLabels[exception.day_type]}
                                                            </Badge>
                                                        </div>
                                                        {exception.description && (
                                                            <p className="text-sm text-gray-600">
                                                                {exception.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(exception)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setDeleteDialog({ open: true, exception })}
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">
                                No exception days yet. Add holidays and other non-working days!
                            </p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Exception Day
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <ExceptionDayForm open={formOpen} onOpenChange={setFormOpen} exceptionDay={editingException} />

            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Exception Day</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this exception day (
                            {deleteDialog.exception && formatDate(deleteDialog.exception.event_date)})? This action cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
