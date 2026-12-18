'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'

const organization = [
    { label: 'Operations', links: [['live', 'Live attendance'], ['requests', 'Correction requests'], ['reports/attendance', 'Attendance report']] },
    { label: 'Directory', links: [['people', 'People'], ['settings/teams', 'Teams'], ['settings/job-titles', 'Job titles']] },
    { label: 'Attendance rules', links: [['settings/policies', 'Policies'], ['settings/exception-days', 'Exception days']] },
    { label: 'Access and reporting', links: [['settings/roles', 'Roles'], ['settings/role-assignments', 'Role assignments'], ['settings/relationship-types', 'Relationship types'], ['settings/reporting-relationships', 'Reporting relationships']] },
]

const team = [
    { label: 'Operations', links: [['requests', 'Correction requests'], ['attendance', 'Team attendance']] },
]

export function WorkspaceRail() {
    const pathname = usePathname()
    const { isAdmin, isApprover } = useAuth()
    const scope = pathname.startsWith('/organization/') ? 'organization' : pathname.startsWith('/team/') ? 'team' : null
    if (!scope || (scope === 'organization' && !isAdmin) || (scope === 'team' && !isApprover && !isAdmin)) return null

    return (
        <nav aria-label={scope === 'organization' ? 'Organization workspace' : 'Team workspace'} className="workspace-rail">
            <p className="workspace-rail-title">{scope === 'organization' ? 'Organization' : 'Team'}</p>
            {(scope === 'organization' ? organization : team).map(group => (
                <div key={group.label}>
                    <p className="workspace-rail-label">{group.label}</p>
                    <ul>
                        {group.links.map(([path, label]) => {
                            const href = '/' + scope + '/' + path
                            const active = pathname === href
                            return (
                                <li key={href}>
                                    <Link href={href} aria-current={active ? 'page' : undefined}
                                        className={cn('workspace-rail-link', active && 'workspace-rail-link-active')}>
                                        {label}
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            ))}
        </nav>
    )
}
