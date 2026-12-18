'use client'

import { useState } from 'react'
import { CalendarOff, Edit, MoreHorizontal, Plus, Search, Sun, Trash2 } from 'lucide-react'
import {
    EmptyState,
    ErrorBanner,
    PageHeader,
    SectionPanel,
    StatusPill,
    type SemanticTone,
} from '@/components/dashboard/OverviewPrimitives'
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
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ExceptionDay, useExceptionDays } from '@/hooks/useExceptionDays'
import { attendanceDay, attendanceShortDate, isAttendanceDate } from '@/lib/attendance-day'
import { ExceptionDayForm } from './ExceptionDayForm'

const typeMeta: Record<ExceptionDay['day_type'], { label: string; tone: SemanticTone }> = {
    HOLIDAY: { label: 'Holiday', tone: 'gold' },
    HALF_DAY: { label: 'Half Day', tone: 'warning' },
    WEEKEND: { label: 'Weekend', tone: 'neutral' },
    OFF_DAY: { label: 'Off Day', tone: 'neutral' },
}

function dayParts(dateStr: string) {
    const day = dateStr.slice(0, 10)
    if (!isAttendanceDate(day)) return { num: '—', mon: '', weekday: '' }
    const d = new Date(`${day}T00:00:00+05:00`)
    return {
        num: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit' }).format(d),
        mon: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', month: 'short' }).format(d),
        weekday: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', weekday: 'long' }).format(d),
    }
}

export function ExceptionDaysManagement() {
    const { exceptionDays, isLoading, error, deleteException } = useExceptionDays()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingException, setEditingException] = useState<ExceptionDay | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; exception: ExceptionDay | null }>({ open: false, exception: null })

    const [todayPkt] = useState(() => attendanceDay(Date.now()))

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

    const filtered = (exceptionDays ?? []).filter((ex) => {
        const q = searchTerm.trim().toLowerCase()
        if (!q) return true
        return (
            (ex.description ?? '').toLowerCase().includes(q)
            || ex.day_type.toLowerCase().includes(q)
            || attendanceShortDate(ex.event_date.slice(0, 10)).toLowerCase().includes(q)
        )
    })

    const upcoming = filtered
        .filter((ex) => ex.event_date.slice(0, 10) >= todayPkt)
        .sort((a, b) => a.event_date.localeCompare(b.event_date))
    const past = filtered
        .filter((ex) => ex.event_date.slice(0, 10) < todayPkt)
        .sort((a, b) => b.event_date.localeCompare(a.event_date))

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Exception Days" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load exception days.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Exception Days"
                    meta={
                        <>
                            <span>{upcoming.length} upcoming</span>
                            <span aria-hidden="true">·</span>
                            <span>{past.length} past</span>
                        </>
                    }
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Add Exception Day
                        </Button>
                    }
                />

                <div className="flex items-center gap-2.5 rounded-xl border border-primary/30 bg-accent/45 px-4 py-3 text-xs text-accent-foreground">
                    <Sun className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Saturdays and Sundays are automatically treated as weekends in attendance policy calculations.</span>
                </div>

                <SectionPanel
                    headingId="exceptions-upcoming-heading"
                    title="Calendar exceptions"
                    count={upcoming.length}
                    action={
                        exceptionDays && exceptionDays.length > 0 ? (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    type="search"
                                    placeholder="Search description, type, date…"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="h-9 pl-9 text-xs"
                                />
                            </div>
                        ) : undefined
                    }
                >
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                        </div>
                    ) : upcoming.length === 0 && past.length === 0 ? (
                        <EmptyState
                            icon={<CalendarOff className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No exception days match your search' : 'No exception days configured'}
                            description="Add public holidays, half-days, or special non-working dates."
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={handleAdd}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Add Exception Day
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <>
                            {upcoming.length > 0 ? (
                                <ul className="divide-y divide-border">
                                    {upcoming.map((ex) => {
                                        const parts = dayParts(ex.event_date)
                                        const meta = typeMeta[ex.day_type]
                                        return (
                                            <li key={ex.exception_id} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-muted/25">
                                                <div className="flex min-w-0 items-center gap-4">
                                                    <div className="grid size-11 shrink-0 place-items-center rounded-lg border border-primary/35 bg-accent text-center leading-tight">
                                                        <span className="font-mono text-sm font-bold text-primary">{parts.num}</span>
                                                        <span className="text-[0.625rem] font-semibold uppercase text-muted-foreground">{parts.mon}</span>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <p className="truncate font-semibold text-foreground">
                                                                {ex.description || meta.label}
                                                            </p>
                                                            <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                                            {parts.weekday} · {attendanceShortDate(ex.event_date.slice(0, 10))}
                                                        </p>
                                                    </div>
                                                </div>

                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${ex.event_date}`}>
                                                            <MoreHorizontal className="size-4" aria-hidden="true" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-40">
                                                        <DropdownMenuItem onClick={() => handleEdit(ex)}>
                                                            <Edit className="mr-2 size-4" aria-hidden="true" />
                                                            Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => setDeleteDialog({ open: true, exception: ex })}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="mr-2 size-4" aria-hidden="true" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </li>
                                        )
                                    })}
                                </ul>
                            ) : (
                                <p className="px-5 py-4 text-sm text-muted-foreground">No upcoming exception days.</p>
                            )}

                            {past.length > 0 && (
                                <details className="border-t border-border">
                                    <summary className="cursor-pointer bg-muted/25 px-5 py-3 text-xs font-semibold text-muted-foreground hover:bg-muted/40">
                                        Past exception days ({past.length})
                                    </summary>
                                    <ul className="divide-y divide-border border-t border-border">
                                        {past.map((ex) => {
                                            const meta = typeMeta[ex.day_type]
                                            return (
                                                <li key={ex.exception_id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm text-muted-foreground">
                                                    <div>
                                                        <span className="font-medium text-foreground/85">{ex.description || meta.label}</span>
                                                        <span className="ml-2 text-xs">{attendanceShortDate(ex.event_date.slice(0, 10))}</span>
                                                    </div>
                                                    <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </details>
                            )}
                        </>
                    )}
                </SectionPanel>
            </div>

            <ExceptionDayForm open={formOpen} onOpenChange={setFormOpen} exceptionDay={editingException} />

            <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Exception Day</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this exception day ({deleteDialog.exception && attendanceShortDate(deleteDialog.exception.event_date.slice(0, 10))})?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
