'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, LogOut, Menu } from 'lucide-react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'
import { usePersonalRequestCue } from '@/hooks/usePersonalRequestCue'
import { cn } from '@/lib/utils'
import { WorkspaceRail } from './WorkspaceRail'

const personalLinks = [
    { href: '/attendance/today', label: 'Today' },
    { href: '/attendance/history', label: 'History' },
    { href: '/attendance/requests', label: 'Requests' },
]

function WorkspaceNavigation({ inDrawer = false }: { inDrawer?: boolean }) {
    const pathname = usePathname()
    const newlyReviewed = usePersonalRequestCue(pathname === '/attendance/requests')
    const { isApprover, isAdmin } = useAuth()
    const managementGroups = [
        ...(isApprover || isAdmin ? [{
            label: 'Team',
            links: [
                { href: '/team/requests', label: 'Team requests' },
                { href: '/team/attendance', label: 'Team attendance' },
            ],
        }] : []),
        ...(isAdmin ? [{
            label: 'Organization',
            links: [
                { href: '/organization/live', label: 'Live attendance' },
                { href: '/organization/requests', label: 'Organization requests' },
                { href: '/organization/reports/attendance', label: 'Attendance report' },
                { href: '/organization/people', label: 'People' },
                { href: '/organization/settings/teams', label: 'Teams' },
                { href: '/organization/settings/job-titles', label: 'Job titles' },
                { href: '/organization/settings/policies', label: 'Attendance policies' },
                { href: '/organization/settings/exception-days', label: 'Exception days' },
                { href: '/organization/settings/roles', label: 'Roles' },
                { href: '/organization/settings/role-assignments', label: 'Role assignments' },
                { href: '/organization/settings/relationship-types', label: 'Relationship types' },
                { href: '/organization/settings/reporting-relationships', label: 'Reporting relationships' },
            ],
        }] : []),
    ]

    return (
        <nav aria-label="Workspaces">
            <ul className={cn('flex', inDrawer ? 'flex-col gap-1' : 'items-center gap-1.5')}>
                {personalLinks.map(({ href, label }) => {
                    const active = pathname === href
                    const link = (
                        <Link
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'flex min-h-11 touch-manipulation items-center px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2',
                                inDrawer
                                    ? 'rounded-md text-foreground outline-ring hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-primary'
                                    : 'attendance-masthead-link',
                            )}
                        >
                                {label}
                                {label === 'Requests' && !active && newlyReviewed > 0 && (
                                    <span className="ml-1.5 rounded bg-attendance-positive-surface px-1.5 text-xs font-semibold text-attendance-positive">
                                        {newlyReviewed}<span className="sr-only"> newly reviewed</span>
                                    </span>
                                )}
                        </Link>
                    )
                    return (
                        <li key={href}>
                            {inDrawer ? <DialogClose asChild>{link}</DialogClose> : link}
                        </li>
                    )
                })}
                {managementGroups.map(({ label, links }, index) => {
                    const groupActive = links.some(({ href }) => pathname === href || pathname.startsWith(href + '/'))
                    if (inDrawer) {
                        return (
                            <li key={label} className="mt-3 border-t border-border pt-3">
                                <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">{label}</p>
                                <ul className="flex flex-col gap-1">
                                    {links.map(({ href, label: linkLabel }) => (
                                        <li key={href}>
                                            <DialogClose asChild>
                                                <Link
                                                    href={href}
                                                    aria-current={pathname === href ? 'page' : undefined}
                                                    className="flex min-h-11 touch-manipulation items-center rounded-md px-3 text-sm font-medium text-foreground outline-ring hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:bg-accent aria-[current=page]:text-primary"
                                                >
                                                    {linkLabel}
                                                </Link>
                                            </DialogClose>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        )
                    }
                    return (
                        <li key={label} className={cn(index === 0 && 'attendance-nav-divider')}>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        aria-current={groupActive ? 'page' : undefined}
                                        className="attendance-masthead-link flex min-h-11 touch-manipulation items-center gap-1 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                                    >
                                        {label}
                                        <ChevronDown className="size-3.5 opacity-75" aria-hidden="true" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" sideOffset={8} className="max-h-[min(70dvh,36rem)] min-w-56 overflow-y-auto">
                                    {links.map(({ href, label: linkLabel }) => (
                                        <DropdownMenuItem key={href} asChild className="min-h-11">
                                            <Link href={href} aria-current={pathname === href ? 'page' : undefined}>{linkLabel}</Link>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
}

function AccountMenu() {
    const { profile, isAdmin, isApprover, signOut } = useAuth()
    const role = isAdmin ? 'Admin' : isApprover ? 'Approver' : 'Employee'
    const name = profile?.name?.trim() || 'Account'
    const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="attendance-account size-11 gap-2 px-0 sm:h-11 sm:w-auto sm:gap-2.5 sm:px-2" aria-label="Account">
                    <span className="attendance-avatar grid size-7 place-items-center rounded-full text-[11px] font-semibold" aria-hidden="true">{initials}</span>
                    <span className="hidden max-w-32 truncate sm:block">{name}</span>
                    <ChevronDown className="hidden size-3.5 opacity-75 sm:block" aria-hidden="true" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="min-w-52">
                <div className="flex max-w-60 flex-col gap-0.5 border-b border-border px-3 py-2">
                    <span className="truncate text-sm font-semibold">{name}</span>
                    <span className="text-xs text-muted-foreground">{role}</span>
                </div>
                <DropdownMenuItem className="min-h-11" onSelect={() => void signOut()}>
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export function ApplicationShell({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const { isAdmin, isApprover } = useAuth()
    const management = (isAdmin && pathname.startsWith('/organization/'))
        || ((isAdmin || isApprover) && pathname.startsWith('/team/'))
    return (
        <ProtectedRoute requiredRole="employee">
            <div className="attendance-workspace min-h-dvh bg-background text-foreground">
                <a href="#workspace-content" className="sr-only z-50 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-md focus:bg-card focus:px-4 focus:py-3 focus:text-sm">
                    Skip to content
                </a>
                <header className="attendance-masthead">
                    <div className="mx-auto flex min-h-15 max-w-[100rem] items-center justify-between gap-3 px-3 sm:px-6">
                        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="ghost" size="icon-lg" className="attendance-account size-11 lg:hidden" aria-label="Open navigation">
                                        <Menu aria-hidden="true" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent aria-describedby={undefined} className="inset-y-0 left-0 grid max-h-dvh w-[min(19rem,calc(100%-2rem))] max-w-none translate-x-0 translate-y-0 content-start gap-6 overflow-y-auto overscroll-contain rounded-none border-y-0 border-l-0 p-5 sm:max-w-none [&>button]:grid [&>button]:size-11 [&>button]:place-items-center">
                                    <DialogTitle className="pr-10">Attendance navigation</DialogTitle>
                                    <WorkspaceNavigation inDrawer />
                                </DialogContent>
                            </Dialog>
                            <Link href="/attendance/today" className="flex min-h-11 items-center gap-2.5 rounded-md text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-3">
                                <Image src="/logo.svg" alt="ARY Tech" width={65} height={18} className="attendance-wordmark" />
                                <span className="attendance-brand-label">Attendance</span>
                            </Link>
                        </div>
                        <div className="hidden lg:block"><WorkspaceNavigation /></div>
                        <AccountMenu />
                    </div>
                </header>
                <div className={cn(management && 'workspace-management-frame')}>
                    {management && <WorkspaceRail />}
                    <main id="workspace-content" tabIndex={-1} className={cn('mx-auto w-full min-w-0 px-4 py-5 focus:outline-none sm:px-6 lg:py-7', !management && 'max-w-[80rem]')}>
                        {children}
                    </main>
                </div>
            </div>
        </ProtectedRoute>
    )
}
