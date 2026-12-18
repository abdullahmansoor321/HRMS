'use client'

import { useMemo, useSyncExternalStore, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    BriefcaseBusiness,
    CalendarClock,
    ChevronDown,
    Home,
    Inbox,
    LogOut,
    Menu,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    SlidersHorizontal,
    Sun,
    UsersRound,
    type LucideIcon,
} from 'lucide-react'
import { CohesanceLogo } from '@/components/brand/CohesanceLogo'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { usePersonalRequestCue } from '@/hooks/usePersonalRequestCue'
import { attendanceShortDate } from '@/lib/attendance-day'
import { cn } from '@/lib/utils'

interface NavItem {
    id: 'home' | 'my-work' | 'inbox' | 'people' | 'attendance' | 'settings'
    href: string
    label: string
    icon: LucideIcon
    badge?: number
    matches: (pathname: string) => boolean
}

const SIDEBAR_STORAGE_KEY = 'cohesance-sidebar-collapsed'
const SIDEBAR_EVENT = 'cohesance:sidebar-collapse'

function subscribeSidebar(callback: () => void) {
    window.addEventListener('storage', callback)
    window.addEventListener(SIDEBAR_EVENT, callback)
    return () => {
        window.removeEventListener('storage', callback)
        window.removeEventListener(SIDEBAR_EVENT, callback)
    }
}

function getSidebarSnapshot(): boolean {
    try {
        return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
    } catch {
        return false
    }
}

function getSidebarServerSnapshot(): boolean {
    return false
}

const routeTitles: Array<{ match: (pathname: string) => boolean; section: string; page: string }> = [
    { match: (p) => p === '/home' || p === '/overview', section: 'Cohesance', page: 'Home' },
    { match: (p) => p === '/my-work' || p === '/attendance/today', section: 'My work', page: 'Today' },
    { match: (p) => p === '/my-work/timesheets' || p === '/attendance/history', section: 'My work', page: 'Timesheets' },
    { match: (p) => p === '/my-work/requests' || p === '/attendance/requests', section: 'My work', page: 'Requests' },
    { match: (p) => p === '/inbox' || p === '/team/requests', section: 'Inbox', page: 'Decision queue' },
    { match: (p) => p === '/organization/requests', section: 'Inbox', page: 'Organization queue' },
    { match: (p) => p === '/people' || p === '/organization/people', section: 'People', page: 'Directory' },
    { match: (p) => p === '/people/departments' || p === '/organization/settings/teams', section: 'People', page: 'Departments' },
    { match: (p) => p === '/people/structure' || p === '/organization/settings/reporting-relationships', section: 'People', page: 'Reporting structure' },
    { match: (p) => p === '/attendance/live' || p === '/organization/live', section: 'Attendance', page: 'Live' },
    { match: (p) => p === '/attendance/records' || p === '/team/attendance', section: 'Attendance', page: 'Records' },
    { match: (p) => p === '/attendance/analytics' || p === '/organization/reports/attendance', section: 'Attendance', page: 'Analytics' },
    { match: (p) => p === '/settings', section: 'Settings', page: 'Workspace configuration' },
    { match: (p) => p.includes('job-titles'), section: 'Settings', page: 'Job titles' },
    { match: (p) => p.includes('relationship-types'), section: 'Settings', page: 'Relationship types' },
    { match: (p) => p.includes('policies'), section: 'Settings', page: 'Attendance policies' },
    { match: (p) => p.includes('exception-days') || p.includes('/settings/attendance/exceptions'), section: 'Settings', page: 'Exception days' },
    { match: (p) => p.endsWith('/roles'), section: 'Settings', page: 'Roles' },
    { match: (p) => p.includes('role-assignments') || p.includes('/settings/access/assignments'), section: 'Settings', page: 'Role assignments' },
]

function usePrimaryDestinations(newlyReviewed: number) {
    const { isApprover, isAdmin } = useAuth()

    return useMemo<NavItem[]>(() => {
        const items: NavItem[] = [
            {
                id: 'home',
                href: '/home',
                label: 'Home',
                icon: Home,
                matches: (p) => p === '/home' || p === '/overview',
            },
            {
                id: 'my-work',
                href: '/my-work',
                label: 'My work',
                icon: BriefcaseBusiness,
                badge: newlyReviewed > 0 ? newlyReviewed : undefined,
                matches: (p) =>
                    p === '/my-work'
                    || p.startsWith('/my-work/')
                    || p === '/attendance/today'
                    || p === '/attendance/history'
                    || p === '/attendance/requests',
            },
        ]

        if (isApprover || isAdmin) {
            items.push({
                id: 'inbox',
                href: isAdmin ? '/inbox?scope=organization' : '/inbox?scope=direct',
                label: 'Inbox',
                icon: Inbox,
                matches: (p) => p === '/inbox' || p === '/team/requests' || p === '/organization/requests',
            })
        }

        if (isAdmin) {
            items.push({
                id: 'people',
                href: '/people',
                label: 'People',
                icon: UsersRound,
                matches: (p) =>
                    p === '/people'
                    || p.startsWith('/people/')
                    || p === '/organization/people'
                    || p === '/organization/settings/teams'
                    || p === '/organization/settings/reporting-relationships',
            })
        }

        if (isApprover || isAdmin) {
            items.push({
                id: 'attendance',
                href: isAdmin ? '/attendance/live' : '/attendance/records',
                label: 'Attendance',
                icon: CalendarClock,
                matches: (p) =>
                    p === '/attendance'
                    || p === '/attendance/live'
                    || p === '/attendance/records'
                    || p === '/attendance/analytics'
                    || p === '/team/attendance'
                    || p === '/organization/live'
                    || p === '/organization/reports/attendance',
            })
        }

        if (isAdmin) {
            items.push({
                id: 'settings',
                href: '/settings',
                label: 'Settings',
                icon: SlidersHorizontal,
                matches: (p) =>
                    p === '/settings'
                    || p.startsWith('/settings/')
                    || (p.startsWith('/organization/settings/')
                        && p !== '/organization/settings/teams'
                        && p !== '/organization/settings/reporting-relationships'),
            })
        }

        return items
    }, [isAdmin, isApprover, newlyReviewed])
}

function SidebarNav({
    collapsed = false,
    inDrawer = false,
}: {
    collapsed?: boolean
    inDrawer?: boolean
}) {
    const pathname = usePathname()
    const onRequestsRoute = pathname === '/my-work/requests' || pathname === '/attendance/requests'
    const newlyReviewed = usePersonalRequestCue(onRequestsRoute)
    const destinations = usePrimaryDestinations(newlyReviewed)

    return (
        <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-1 px-3 py-5">
            <ul className="flex flex-col gap-1">
                {destinations.map(({ id, href, label, icon: Icon, badge, matches }) => {
                    const active = matches(pathname)
                    const linkContent = (
                        <Link
                            href={href}
                            title={collapsed ? label : undefined}
                            aria-label={collapsed ? label : undefined}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'group relative flex min-h-11 touch-manipulation items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                collapsed && 'justify-center px-0',
                                active
                                    ? 'cohesance-nav-active font-semibold'
                                    : 'border border-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-foreground',
                            )}
                        >
                            <Icon
                                aria-hidden="true"
                                className={cn(
                                    'size-[1.0625rem] shrink-0 transition-colors',
                                    active ? 'text-current' : 'text-muted-foreground group-hover:text-foreground',
                                )}
                            />
                            {!collapsed && (
                                <>
                                    <span className="truncate">{label}</span>
                                    {badge !== undefined && badge > 0 && !active && (
                                        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold tabular-nums text-primary-foreground">
                                            {badge}
                                            <span className="sr-only"> newly reviewed</span>
                                        </span>
                                    )}
                                </>
                            )}
                            {collapsed && badge !== undefined && badge > 0 && !active && (
                                <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" aria-hidden="true" />
                            )}
                        </Link>
                    )

                    return (
                        <li key={id}>
                            {inDrawer ? <DialogClose asChild>{linkContent}</DialogClose> : linkContent}
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
}

function ThemeToggle() {
    const { theme, toggleTheme } = useTheme()
    const nextLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={nextLabel}
            title={nextLabel}
            className="size-9 rounded-lg border border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-foreground"
        >
            {theme === 'dark' ? (
                <Sun className="size-4 text-gold-champagne" aria-hidden="true" />
            ) : (
                <Moon className="size-4 text-primary" aria-hidden="true" />
            )}
        </Button>
    )
}

function AccountMenu() {
    const { profile, isAdmin, isApprover, signOut } = useAuth()
    const primaryRole = isAdmin ? 'Admin' : isApprover ? 'Approver' : 'Employee'
    const subtitle = profile?.JobTitles?.title_name || primaryRole
    const name = profile?.name?.trim() || 'Account'
    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || 'U'

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    className="h-10 gap-2.5 rounded-lg border border-transparent px-2 text-left hover:border-border hover:bg-card data-[state=open]:border-primary/35 data-[state=open]:bg-accent"
                    aria-label="Account menu"
                >
                    <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/45 bg-accent text-xs font-semibold text-accent-foreground"
                    >
                        {initials}
                    </span>
                    <span className="hidden min-w-0 flex-col sm:flex">
                        <span className="max-w-36 truncate text-sm leading-tight font-medium text-foreground">
                            {name}
                        </span>
                        <span className="max-w-36 truncate text-[0.6875rem] leading-tight text-muted-foreground">
                            {subtitle}
                        </span>
                    </span>
                    <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="min-w-60">
                <div className="flex flex-col gap-1 border-b border-border px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">{name}</span>
                        <span className="rounded-full border border-primary/30 bg-accent px-2 py-0.5 text-[0.6875rem] font-medium text-accent-foreground">
                            {primaryRole}
                        </span>
                    </div>
                    {profile?.email && (
                        <span className="truncate text-xs text-muted-foreground">{profile.email}</span>
                    )}
                    {profile?.Teams?.team_name && (
                        <span className="truncate text-xs text-muted-foreground">
                            {profile.Teams.team_name}
                        </span>
                    )}
                </div>
                <DropdownMenuItem
                    className="min-h-10 cursor-pointer text-destructive focus:text-destructive"
                    onSelect={() => void signOut()}
                >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

function SidebarWorkspaceFooter({ collapsed }: { collapsed: boolean }) {
    const { profile, isAdmin, isApprover } = useAuth()
    if (collapsed) return null

    const team = profile?.Teams?.team_name
    const scopeLabel = isAdmin ? 'Organization scope' : isApprover ? 'Direct-report scope' : 'Personal workspace'

    return (
        <div className="border-t border-sidebar-border px-4 py-3">
            <div className="rounded-lg border border-border/80 bg-card/70 px-3 py-2.5">
                <p className="truncate text-xs font-semibold text-foreground">
                    {team || 'ARY Tech'}
                </p>
                <p className="mt-0.5 truncate text-[0.6875rem] text-muted-foreground">
                    {scopeLabel}
                </p>
            </div>
        </div>
    )
}

export function ApplicationShell({ children }: { children: ReactNode }) {
    const pathname = usePathname()
    const { day, time } = useAttendanceClock()
    const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, getSidebarServerSnapshot)

    function toggleCollapsed() {
        try {
            window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(!collapsed))
            window.dispatchEvent(new Event(SIDEBAR_EVENT))
        } catch {
            // Ignore storage errors
        }
    }

    const crumb = routeTitles.find((item) => item.match(pathname)) ?? { section: 'Cohesance', page: 'Workspace' }

    return (
        <ProtectedRoute requiredRole="employee">
            <div className="attendance-workspace flex min-h-dvh bg-background text-foreground">
                <a
                    href="#workspace-content"
                    className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:rounded-md focus:border focus:border-primary focus:bg-card focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-foreground"
                >
                    Skip to content
                </a>

                <aside
                    className={cn(
                        'hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-dvh',
                        collapsed ? 'w-[4.5rem]' : 'w-60',
                    )}
                >
                    <div
                        className={cn(
                            'flex h-16 items-center border-b border-sidebar-border px-3',
                            collapsed ? 'justify-center' : 'justify-between px-4',
                        )}
                    >
                        <Link
                            href="/home"
                            aria-label="Cohesance Home"
                            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            <CohesanceLogo collapsed={collapsed} size="md" />
                        </Link>

                        {!collapsed && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={toggleCollapsed}
                                aria-label="Collapse sidebar"
                                title="Collapse sidebar"
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <PanelLeftClose className="size-4" aria-hidden="true" />
                            </Button>
                        )}
                    </div>

                    {collapsed && (
                        <div className="flex justify-center border-b border-sidebar-border py-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={toggleCollapsed}
                                aria-label="Expand sidebar"
                                title="Expand sidebar"
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <PanelLeftOpen className="size-4" aria-hidden="true" />
                            </Button>
                        </div>
                    )}

                    <SidebarNav collapsed={collapsed} />
                    <SidebarWorkspaceFooter collapsed={collapsed} />
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-10 border border-border/70 lg:hidden"
                                        aria-label="Open navigation"
                                    >
                                        <Menu className="size-5" aria-hidden="true" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent
                                    aria-describedby={undefined}
                                    className="inset-y-0 left-0 flex max-h-dvh w-[min(19.5rem,calc(100%-2rem))] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-y-0 border-l-0 bg-sidebar p-0 sm:max-w-none [&>button]:top-3.5 [&>button]:right-3.5 [&>button]:grid [&>button]:size-9 [&>button]:place-items-center"
                                >
                                    <DialogTitle className="sr-only">Cohesance navigation</DialogTitle>
                                    <div className="flex h-16 items-center border-b border-sidebar-border px-4">
                                        <CohesanceLogo size="md" />
                                    </div>
                                    <SidebarNav inDrawer />
                                    <SidebarWorkspaceFooter collapsed={false} />
                                </DialogContent>
                            </Dialog>

                            <Link
                                href="/home"
                                className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
                                aria-label="Cohesance Home"
                            >
                                <CohesanceLogo collapsed size="sm" />
                            </Link>

                            <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-sm sm:flex">
                                <span className="text-muted-foreground">{crumb.section}</span>
                                <span aria-hidden="true" className="text-border">/</span>
                                <span className="font-medium text-foreground">{crumb.page}</span>
                            </nav>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            {day && (
                                <div
                                    className="hidden items-center gap-2 rounded-lg border border-border/80 bg-card px-3 py-1.5 text-xs md:flex"
                                    title="Server-anchored Pakistan Standard Time (PKT)"
                                >
                                    <span className="font-medium text-foreground">
                                        {attendanceShortDate(day)}
                                    </span>
                                    <span aria-hidden="true" className="h-3 w-px bg-border" />
                                    <span className="font-mono font-medium tabular-nums text-primary">
                                        {time} PKT
                                    </span>
                                </div>
                            )}

                            <ThemeToggle />
                            <AccountMenu />
                        </div>
                    </header>

                    <main
                        id="workspace-content"
                        tabIndex={-1}
                        className="mx-auto w-full max-w-[92rem] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-7"
                    >
                        {children}
                    </main>
                </div>
            </div>
        </ProtectedRoute>
    )
}
