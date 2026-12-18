'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { AdminOverview } from '@/components/dashboard/AdminOverview'
import { ApproverOverview } from '@/components/dashboard/ApproverOverview'
import { EmployeeOverview } from '@/components/dashboard/EmployeeOverview'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'

type OverviewPerspective = 'admin' | 'approver' | 'employee'

export function RoleOverview() {
    const { isAdmin, isApprover, isEmployee } = useAuth()
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const availablePerspectives: { id: OverviewPerspective; label: string }[] = [
        ...(isAdmin ? [{ id: 'admin' as const, label: 'Organization' }] : []),
        ...(isApprover || isAdmin ? [{ id: 'approver' as const, label: 'Team' }] : []),
        ...(isEmployee || isApprover || isAdmin ? [{ id: 'employee' as const, label: 'Personal' }] : []),
    ]

    const defaultPerspective: OverviewPerspective = isAdmin
        ? 'admin'
        : isApprover
            ? 'approver'
            : 'employee'

    const requested = searchParams.get('view') as OverviewPerspective | null
    const activePerspective: OverviewPerspective =
        requested && availablePerspectives.some((p) => p.id === requested)
            ? requested
            : defaultPerspective

    const showPerspectiveSwitcher = availablePerspectives.length > 1

    function switchPerspective(next: OverviewPerspective) {
        const basePath = pathname === '/overview' ? '/overview' : '/home'
        if (next === defaultPerspective) {
            router.replace(basePath, { scroll: false })
        } else {
            router.replace(`${basePath}?view=${next}`, { scroll: false })
        }
    }

    return (
        <div className="space-y-5">
            {showPerspectiveSwitcher && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                        role="tablist"
                        aria-label="Overview perspective"
                        className="inline-flex rounded-lg border border-border bg-card p-1"
                    >
                        {availablePerspectives.map(({ id, label }) => {
                            const selected = activePerspective === id
                            return (
                                <button
                                    key={id}
                                    role="tab"
                                    type="button"
                                    aria-selected={selected}
                                    onClick={() => switchPerspective(id)}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                                        selected
                                            ? 'bg-accent text-accent-foreground border border-primary/30'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {label}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {activePerspective === 'admin' && isAdmin ? (
                <AdminOverview />
            ) : activePerspective === 'approver' && (isApprover || isAdmin) ? (
                <ApproverOverview />
            ) : (
                <EmployeeOverview />
            )}
        </div>
    )
}
