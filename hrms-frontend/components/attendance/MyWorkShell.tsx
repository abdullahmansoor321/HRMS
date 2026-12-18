'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageHeader, WorkspaceTabNav } from '@/components/dashboard/OverviewPrimitives'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { usePersonalRequestCue } from '@/hooks/usePersonalRequestCue'
import { attendanceDateLabel } from '@/lib/attendance-day'

export function MyWorkShell({
    title = 'My work',
    actions,
    children,
}: {
    title?: string
    actions?: ReactNode
    children: ReactNode
}) {
    const pathname = usePathname()
    const { day, time } = useAttendanceClock()
    const onRequests = pathname === '/my-work/requests' || pathname === '/attendance/requests'
    const newlyReviewed = usePersonalRequestCue(onRequests)

    const isToday = pathname === '/my-work' || pathname === '/attendance/today'
    const isTimesheets = pathname === '/my-work/timesheets' || pathname === '/attendance/history'

    return (
        <div className="space-y-5">
            <PageHeader
                title={title}
                meta={
                    <>
                        {day && <time dateTime={day}>{attendanceDateLabel(day)}</time>}
                        {time && time !== '—' && (
                            <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{time} PKT</span>
                            </>
                        )}
                    </>
                }
                actions={actions}
            />

            <WorkspaceTabNav
                label="My work sections"
                items={[
                    { href: '/my-work', label: 'Today', active: isToday },
                    { href: '/my-work/timesheets', label: 'Timesheets', active: isTimesheets },
                    {
                        href: '/my-work/requests',
                        label: 'Requests',
                        active: onRequests,
                        badge: newlyReviewed > 0 ? newlyReviewed : undefined,
                    },
                ]}
            />

            {children}
        </div>
    )
}
