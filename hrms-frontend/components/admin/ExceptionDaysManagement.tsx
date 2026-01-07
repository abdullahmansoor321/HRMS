'use client'

import { useState } from 'react'
import { useExceptionDays, ExceptionDay } from '@/hooks/useExceptionDays'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Calendar,
    Plus,
    Edit,
    Trash2,
    MoreVertical,
    Search,
    XCircle,
    Sun,
    PartyPopper,
    Clock,
    CalendarOff
} from 'lucide-react'
import { format, isAfter, isBefore, startOfToday } from 'date-fns'
import { cn } from '@/lib/utils'

// Exception type configurations - dark mode compatible
const exceptionTypeConfig = {
    HOLIDAY: {
        icon: PartyPopper,
        bg: 'bg-red-500/20',
        text: 'text-red-400',
        border: 'border-red-500/30',
        label: 'Holiday',
        accent: 'bg-gradient-to-r from-red-500 to-rose-600'
    },
    WEEKEND: {
        icon: Sun,
        bg: 'bg-blue-500/20',
        text: 'text-blue-400',
        border: 'border-blue-500/30',
        label: 'Weekend',
        accent: 'bg-gradient-to-r from-blue-500 to-indigo-600'
    },
    OFF_DAY: {
        icon: CalendarOff,
        bg: 'bg-muted/50',
        text: 'text-muted-foreground',
        border: 'border-border/50',
        label: 'Off Day',
        accent: 'bg-gradient-to-r from-slate-500 to-slate-600'
    },
    HALF_DAY: {
        icon: Clock,
        bg: 'bg-amber-500/20',
        text: 'text-amber-400',
        border: 'border-amber-500/30',
        label: 'Half Day',
        accent: 'bg-gradient-to-r from-amber-500 to-orange-600'
    },
}

export function ExceptionDaysManagement() {
    const { exceptionDays, isLoading, error, deleteException } = useExceptionDays()
    const [searchTerm, setSearchTerm] = useState('')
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
        return format(new Date(dateStr), 'MMM dd, yyyy')
    }

    const formatDayOfWeek = (dateStr: string) => {
        return format(new Date(dateStr), 'EEEE')
    }

    const isUpcoming = (dateStr: string) => {
        return isAfter(new Date(dateStr), startOfToday()) ||
            format(new Date(dateStr), 'yyyy-MM-dd') === format(startOfToday(), 'yyyy-MM-dd')
    }

    const isPast = (dateStr: string) => {
        return isBefore(new Date(dateStr), startOfToday())
    }

    const filteredExceptions = exceptionDays?.filter(ex =>
        ex.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ex.day_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formatDate(ex.event_date).toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Separate upcoming and past
    const upcomingExceptions = filteredExceptions?.filter(ex => isUpcoming(ex.event_date)) || []
    const pastExceptions = filteredExceptions?.filter(ex => isPast(ex.event_date)) || []

    // Sort upcoming by date ascending, past by date descending
    upcomingExceptions.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
    pastExceptions.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime())

    // Stats
    const holidayCount = exceptionDays?.filter(e => e.day_type === 'HOLIDAY').length || 0
    const upcomingCount = upcomingExceptions.length

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load exception days</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Please check your permissions.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card className="glass-card border-border/50">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl bg-muted/50" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40 bg-muted/50" />
                            <Skeleton className="h-4 w-60 bg-muted/50" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-16 w-full rounded-xl bg-muted/50" />
                        <Skeleton className="h-16 w-full rounded-xl bg-muted/50" />
                        <Skeleton className="h-16 w-full rounded-xl bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="glass-card border-border/50">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg shadow-rose-500/20">
                                <Calendar className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Exception Days</CardTitle>
                                <CardDescription className="text-sm">
                                    {holidayCount} holidays • {upcomingCount} upcoming
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 shadow-lg shadow-rose-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Exception Day
                        </Button>
                    </div>

                    {/* Info Banner */}
                    <div className="flex items-start gap-2 mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                        <Sun className="h-4 w-4 text-blue-400 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-blue-400">
                            Saturday and Sunday are automatically treated as weekends by the system.
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Search */}
                    {exceptionDays && exceptionDays.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by description, type, or date..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                    )}

                    {(upcomingExceptions.length > 0 || pastExceptions.length > 0) ? (
                        <div className="space-y-6">
                            {/* Upcoming Exceptions */}
                            {upcomingExceptions.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-emerald-400" />
                                        Upcoming ({upcomingExceptions.length})
                                    </h3>
                                    <div className="space-y-2">
                                        {upcomingExceptions.map((exception) => {
                                            const config = exceptionTypeConfig[exception.day_type]
                                            const Icon = config.icon

                                            return (
                                                <div
                                                    key={exception.exception_id}
                                                    className="group flex items-center gap-4 p-4 bg-card border-2 border-border/50 rounded-xl hover:border-rose-500/30 hover:shadow-md transition-all duration-200"
                                                >
                                                    {/* Date Badge */}
                                                    <div className="flex-shrink-0 w-16 text-center">
                                                        <div className={cn(
                                                            "h-14 w-14 rounded-xl flex flex-col items-center justify-center mx-auto",
                                                            config.bg
                                                        )}>
                                                            <span className={cn("text-lg font-bold", config.text)}>
                                                                {format(new Date(exception.event_date), 'd')}
                                                            </span>
                                                            <span className={cn("text-xs uppercase", config.text)}>
                                                                {format(new Date(exception.event_date), 'MMM')}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Info */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <p className="font-semibold text-foreground">
                                                                {formatDayOfWeek(exception.event_date)}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className={cn(config.bg, config.text, config.border)}
                                                            >
                                                                <Icon className="h-3 w-3 mr-1" />
                                                                {config.label}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground mt-0.5">
                                                            {exception.description || 'No description'}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground/70 mt-1">
                                                            {formatDate(exception.event_date)}
                                                        </p>
                                                    </div>

                                                    {/* Actions */}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                            >
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-44">
                                                            <DropdownMenuItem onClick={() => handleEdit(exception)}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => setDeleteDialog({ open: true, exception })}
                                                                className="text-red-600 focus:text-red-600"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Past Exceptions */}
                            {pastExceptions.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                        <Clock className="h-4 w-4" />
                                        Past ({pastExceptions.length})
                                    </h3>
                                    <div className="space-y-2 opacity-75">
                                        {pastExceptions.slice(0, 5).map((exception) => {
                                            const config = exceptionTypeConfig[exception.day_type]
                                            const Icon = config.icon

                                            return (
                                                <div
                                                    key={exception.exception_id}
                                                    className="flex items-center justify-between p-3 bg-muted/50 border border-border/50 rounded-lg"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-8 w-8 bg-card border border-border/50 rounded-lg flex items-center justify-center">
                                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-medium text-muted-foreground">
                                                                {exception.description || config.label}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground/70">
                                                                {formatDate(exception.event_date)} • {formatDayOfWeek(exception.event_date)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge variant="secondary" className="text-xs">
                                                        {config.label}
                                                    </Badge>
                                                </div>
                                            )
                                        })}
                                        {pastExceptions.length > 5 && (
                                            <p className="text-sm text-muted-foreground text-center py-2">
                                                + {pastExceptions.length - 5} more past exceptions
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Calendar className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm ? 'No exception days match your search' : 'No exception days yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Add holidays and other non-working days'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Exception Day
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <ExceptionDayForm open={formOpen} onOpenChange={setFormOpen} exceptionDay={editingException} />

            {/* Delete Confirmation */}
            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Delete Exception Day</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to delete this exception day ({deleteDialog.exception && formatDate(deleteDialog.exception.event_date)})?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-lg">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
