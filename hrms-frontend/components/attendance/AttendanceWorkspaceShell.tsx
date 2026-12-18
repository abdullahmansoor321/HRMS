'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageHeader, WorkspaceTabNav } from '@/components/dashboard/OverviewPrimitives'
import { useAuth } from '@/contexts/AuthContext'

export function AttendanceWorkspaceShell({
    title = 'Attendance',
    meta,
    actions,
    children,
}: {
    title?: string
    meta?: ReactNode
    actions?: ReactNode
    children: ReactNode
}) {
    const { isAdmin } = useAuth()
    const pathname = usePathname()

    const isLive = pathname === '/attendance/live' || pathname === '/organization/live'
    const isAnalytics = pathname === '/attendance/analytics' || pathname === '/organization/reports/attendance'
    const isRecords = !isLive && !isAnalytics

    const items = isAdmin
        ? [
            { href: '/attendance/live', label: 'Live', active: isLive },
            { href: '/attendance/records?scope=direct', label: 'Direct-report records', active: isRecords },
            { href: '/attendance/analytics', label: 'Analytics & export', active: isAnalytics },
        ]
        : [
            { href: '/attendance/records?scope=direct', label: 'Direct-report records', active: true },
        ]

    return (
        <div className="space-y-5">
            <PageHeader
                title={title}
                meta={meta}
                actions={actions}
            />

            <WorkspaceTabNav label="Attendance views" items={items} />

            {children}
        </div>
    )
}
