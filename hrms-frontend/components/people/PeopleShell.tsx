'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageHeader, WorkspaceTabNav } from '@/components/dashboard/OverviewPrimitives'

export function PeopleShell({
    meta,
    actions,
    children,
}: {
    meta?: ReactNode
    actions?: ReactNode
    children: ReactNode
}) {
    const pathname = usePathname()

    const isDepartments = pathname === '/people/departments' || pathname === '/organization/settings/teams'
    const isStructure = pathname === '/people/structure' || pathname === '/organization/settings/reporting-relationships'
    const isDirectory = !isDepartments && !isStructure

    return (
        <div className="space-y-5">
            <PageHeader
                title="People"
                meta={meta ?? <span>Directory, department ownership, and reporting relationships</span>}
                actions={actions}
            />

            <WorkspaceTabNav
                label="People sections"
                items={[
                    { href: '/people', label: 'Directory', active: isDirectory },
                    { href: '/people/departments', label: 'Departments', active: isDepartments },
                    { href: '/people/structure', label: 'Reporting structure', active: isStructure },
                ]}
            />

            {children}
        </div>
    )
}
