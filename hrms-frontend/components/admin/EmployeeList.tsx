'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
    ArrowUpRight,
    Briefcase,
    Building2,
    Calendar,
    Edit,
    Mail,
    MoreHorizontal,
    Phone,
    Search,
    Shield,
    UserCheck,
    UserPlus,
    Users,
    UserX,
} from 'lucide-react'
import {
    EmployeeAvatar,
    EmptyState,
    ErrorBanner,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
import { PeopleShell } from '@/components/people/PeopleShell'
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
import { EmployeeWithRelations, useEmployees } from '@/hooks/useEmployees'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { useEmployeeRoles } from '@/hooks/useEmployeeRoles'
import { useReportingStructure } from '@/hooks/useReportingStructure'
import { attendanceShortDate, formatDuration, isAttendanceDate, shiftAttendanceDay } from '@/lib/attendance-day'
import { cn } from '@/lib/utils'
import { EmployeeForm } from './EmployeeForm'
import { EmployeeProfileCard } from './EmployeeProfileCard'

function formatJoinedDate(dateStr: string | null | undefined): string {
    if (!dateStr) return 'Not set'
    const day = dateStr.slice(0, 10)
    return isAttendanceDate(day) ? attendanceShortDate(day) : dateStr
}

function EmployeeAttendanceTab({ employeeId }: { employeeId: number }) {
    const { day: today } = useAttendanceClock()
    const from = today ? shiftAttendanceDay(today, -13) : undefined
    const { summary, days, isLoading, error } = useAttendanceSummary(from, today, employeeId)

    if (isLoading || !today) {
        return <p className="px-5 py-4 text-xs text-muted-foreground">Loading 14-day attendance summary…</p>
    }
    if (error || !summary) {
        return <p className="px-5 py-4 text-xs text-attendance-warning">Attendance summary unavailable for this record.</p>
    }

    return (
        <div className="space-y-3 px-5 py-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Last 14 PKT days</span>
                <Link
                    href={`/attendance/analytics?employee=${employeeId}`}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                    Open in Analytics
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
            </div>
            <dl className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/25 p-3 text-xs">
                <div>
                    <dt className="text-muted-foreground">Worked</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
                        {formatDuration(summary.total_worked_hours)}
                    </dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Required</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
                        {formatDuration(summary.total_required_hours)}
                    </dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Violation</dt>
                    <dd className={cn(
                        'mt-0.5 font-mono font-semibold tabular-nums',
                        summary.total_violation_hours > 0 ? 'text-attendance-warning' : 'text-foreground',
                    )}>
                        {formatDuration(summary.total_violation_hours)}
                    </dd>
                </div>
            </dl>
            <p className="text-xs text-muted-foreground">
                {days.filter((d) => d.worked_hours > 0).length} days with recorded punches · {summary.total_leaves} unrecorded
            </p>
        </div>
    )
}

function EmployeeAccessTab({ employeeId }: { employeeId: number }) {
    const { employeeRoles, isLoading } = useEmployeeRoles()
    const assigned = useMemo(
        () => (employeeRoles ?? []).filter((r) => r.employee_id === employeeId),
        [employeeRoles, employeeId],
    )

    if (isLoading) {
        return <p className="px-5 py-4 text-xs text-muted-foreground">Loading assigned roles…</p>
    }

    return (
        <div className="space-y-3 px-5 py-4 text-xs">
            <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Assigned roles</span>
                <Link
                    href="/settings/access/assignments"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                    Manage access
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
            </div>
            {assigned.length === 0 ? (
                <p className="text-muted-foreground">Baseline Employee role only.</p>
            ) : (
                <ul className="flex flex-wrap gap-1.5">
                    {assigned.map((role) => (
                        <li key={role.employee_role_id}>
                            <StatusPill tone="gold">{role.Roles.role_name}</StatusPill>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

function EmployeeInspector({
    employee,
    approverName,
    managers,
    directReportsCount,
    onEdit,
    onDeactivate,
    onReactivate,
}: {
    employee: EmployeeWithRelations
    approverName: string | null
    managers: Array<{ id: number; name: string; relType: string; isAttendance: boolean }>
    directReportsCount: number
    onEdit: (emp: EmployeeWithRelations) => void
    onDeactivate: (emp: EmployeeWithRelations) => void
    onReactivate: (emp: EmployeeWithRelations) => void
}) {
    const [tab, setTab] = useState<'overview' | 'attendance' | 'relationships' | 'access'>('overview')

    return (
        <aside aria-label="Selected employee details" className="sticky top-22 overflow-hidden rounded-xl border border-border bg-card">
            <div className="cohesance-hero-band border-b border-border p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                        <EmployeeAvatar name={employee.name} size="lg" active={employee.is_active} />
                        <div className="min-w-0">
                            <h2 className="truncate font-display text-xl font-semibold text-foreground">
                                {employee.name}
                            </h2>
                            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                                EMP-{String(employee.employee_id).padStart(4, '0')}
                            </p>
                        </div>
                    </div>
                    <StatusPill tone={employee.is_active ? 'positive' : 'negative'} dot>
                        {employee.is_active ? 'Active' : 'Inactive'}
                    </StatusPill>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="size-3.5 text-primary" aria-hidden="true" />
                        {employee.JobTitles?.title_name || 'No job title'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <Building2 className="size-3.5 text-primary" aria-hidden="true" />
                        {employee.Teams?.team_name || 'Unassigned'}
                    </span>
                </div>
            </div>

            <div className="flex overflow-x-auto border-b border-border px-4" role="tablist" aria-label="Employee inspector tabs">
                {([
                    ['overview', 'Overview'],
                    ['attendance', 'Attendance'],
                    ['relationships', 'Reporting'],
                    ['access', 'Access'],
                ] as const).map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={tab === key}
                        onClick={() => setTab(key)}
                        className={cn(
                            'shrink-0 border-b-2 px-2.5 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                            tab === key
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'overview' && (
                <dl className="divide-y divide-border text-sm">
                    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Mail className="size-3.5" aria-hidden="true" />
                            Email
                        </dt>
                        <dd className="truncate font-medium text-foreground">{employee.email}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Phone className="size-3.5" aria-hidden="true" />
                            Phone
                        </dt>
                        <dd className="font-mono text-xs text-foreground">{employee.contact_no || 'Not provided'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <dt className="text-xs text-muted-foreground">Configured policy</dt>
                        <dd className="text-right font-medium text-foreground">
                            <span>{employee.AttendancePolicies?.policy_name || 'Team / Global Default'}</span>
                            <Link href="/settings/attendance/policies" className="block text-[0.6875rem] font-normal text-primary hover:underline">
                                Policy definitions →
                            </Link>
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Shield className="size-3.5" aria-hidden="true" />
                            Approver
                        </dt>
                        <dd className="truncate font-medium text-primary">
                            {approverName || 'Not assigned'}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="size-3.5" aria-hidden="true" />
                            Joined
                        </dt>
                        <dd className="tabular-nums text-foreground">{formatJoinedDate(employee.joined_at)}</dd>
                    </div>
                </dl>
            )}

            {tab === 'attendance' && <EmployeeAttendanceTab employeeId={employee.employee_id} />}

            {tab === 'relationships' && (
                <div className="space-y-3 px-5 py-4 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                            Reports to ({managers.length}) · Direct reports ({directReportsCount})
                        </span>
                        <Link
                            href="/people/structure"
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                            Edit structure
                            <ArrowUpRight className="size-3" aria-hidden="true" />
                        </Link>
                    </div>
                    {managers.length === 0 ? (
                        <p className="text-muted-foreground">No incoming manager links assigned.</p>
                    ) : (
                        <ul className="divide-y divide-border rounded-lg border border-border">
                            {managers.map((m) => (
                                <li key={m.id} className="flex items-center justify-between gap-2 px-3 py-2">
                                    <div>
                                        <p className="font-medium text-foreground">{m.name}</p>
                                        <p className="text-[0.6875rem] text-muted-foreground">{m.relType}</p>
                                    </div>
                                    <StatusPill tone={m.isAttendance ? 'gold' : 'neutral'}>
                                        {m.isAttendance ? 'Attendance' : 'Org only'}
                                    </StatusPill>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {tab === 'access' && <EmployeeAccessTab employeeId={employee.employee_id} />}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3.5">
                {employee.is_active ? (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onDeactivate(employee)}
                        className="text-attendance-warning hover:border-attendance-warning/50"
                    >
                        <UserX className="size-3.5" aria-hidden="true" />
                        Deactivate
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onReactivate(employee)}
                        className="text-attendance-positive hover:border-attendance-positive/50"
                    >
                        <UserCheck className="size-3.5" aria-hidden="true" />
                        Reactivate
                    </Button>
                )}
                <Button size="sm" variant="gold" onClick={() => onEdit(employee)}>
                    <Edit className="size-3.5" aria-hidden="true" />
                    Edit details
                </Button>
            </div>
        </aside>
    )
}

export function EmployeeList() {
    const searchParams = useSearchParams()
    const { employees, isLoading, error, refetch, deactivateEmployee, activateEmployee } = useEmployees()
    const { structures } = useReportingStructure()

    const initialTeamParam = searchParams.get('team') === '0' ? 'unassigned' : 'all'
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
    const [teamFilter, setTeamFilter] = useState<string>(initialTeamParam)
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
    const [formOpen, setFormOpen] = useState(false)
    const [editingEmployee, setEditingEmployee] = useState<EmployeeWithRelations | null>(null)
    const [viewOpen, setViewOpen] = useState(false)
    const [viewingEmployee, setViewingEmployee] = useState<EmployeeWithRelations | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{ open: boolean; employee: EmployeeWithRelations | null }>({ open: false, employee: null })
    const [activateDialog, setActivateDialog] = useState<{ open: boolean; employee: EmployeeWithRelations | null }>({ open: false, employee: null })

    const approverMap = useMemo(() => {
        const map = new Map<number, string>()
        if (!structures || !employees) return map
        const empNameMap = new Map(employees.map((e) => [e.employee_id, e.name]))
        for (const s of structures) {
            if (s.RelationshipType?.used_for_attendance) {
                const mgr = s.Manager?.name || empNameMap.get(s.reports_to_employee_id)
                if (mgr) map.set(s.employee_id, mgr)
            }
        }
        return map
    }, [structures, employees])

    const teamNames = useMemo(() => {
        const set = new Set<string>()
        for (const emp of employees ?? []) {
            if (emp.Teams?.team_name) set.add(emp.Teams.team_name)
        }
        return [...set].sort()
    }, [employees])

    const filteredEmployees = useMemo(() => {
        const q = searchTerm.trim().toLowerCase()
        return (employees ?? []).filter((emp) => {
            const matchesSearch =
                !q
                || emp.name.toLowerCase().includes(q)
                || emp.email.toLowerCase().includes(q)
                || `emp-${String(emp.employee_id).padStart(4, '0')}`.includes(q)
                || (emp.Teams?.team_name ?? '').toLowerCase().includes(q)
                || (emp.JobTitles?.title_name ?? '').toLowerCase().includes(q)

            const matchesStatus =
                statusFilter === 'all'
                || (statusFilter === 'active' && emp.is_active)
                || (statusFilter === 'inactive' && !emp.is_active)

            const matchesTeam =
                teamFilter === 'all'
                || (teamFilter === 'unassigned' ? !emp.Teams?.team_name : emp.Teams?.team_name === teamFilter)

            return matchesSearch && matchesStatus && matchesTeam
        })
    }, [employees, searchTerm, statusFilter, teamFilter])

    const activeCount = employees?.filter((e) => e.is_active).length ?? 0
    const inactiveCount = employees?.filter((e) => !e.is_active).length ?? 0
    const totalCount = employees?.length ?? 0

    const selectedEmployee = useMemo(
        () => filteredEmployees.find((e) => e.employee_id === selectedEmployeeId) ?? filteredEmployees[0] ?? null,
        [filteredEmployees, selectedEmployeeId],
    )

    const handleEdit = (employee: EmployeeWithRelations) => {
        setEditingEmployee(employee)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingEmployee(null)
        setFormOpen(true)
    }

    const handleDeactivate = async () => {
        if (deactivateDialog.employee) {
            await deactivateEmployee.mutateAsync(deactivateDialog.employee.employee_id)
            setDeactivateDialog({ open: false, employee: null })
        }
    }

    const handleActivate = async () => {
        if (activateDialog.employee) {
            await activateEmployee.mutateAsync(activateDialog.employee.employee_id)
            setActivateDialog({ open: false, employee: null })
        }
    }

    if (error) {
        return (
            <PeopleShell>
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load employees.'}
                    onRetry={() => void refetch()}
                    className="rounded-xl border border-border"
                />
            </PeopleShell>
        )
    }

    return (
        <>
            <PeopleShell
                meta={
                    <>
                        <span>{totalCount} total</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-attendance-positive">{activeCount} active</span>
                        {inactiveCount > 0 && (
                            <>
                                <span aria-hidden="true">·</span>
                                <span>{inactiveCount} inactive</span>
                            </>
                        )}
                    </>
                }
                actions={
                    <Button variant="gold" className="h-10" onClick={handleAdd}>
                        <UserPlus className="size-4" aria-hidden="true" />
                        Add Employee
                    </Button>
                }
            >

                {isLoading ? (
                    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_23rem]">
                        <Skeleton className="h-[30rem] rounded-xl" />
                        <Skeleton className="hidden h-[24rem] rounded-xl xl:block" />
                    </div>
                ) : (
                    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_23rem]">
                        <SectionPanel
                            headingId="directory-table-heading"
                            title="Workforce roster"
                            count={filteredEmployees.length}
                            headerClassName="flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                            action={
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs">
                                        {([
                                            ['all', `All (${totalCount})`],
                                            ['active', `Active (${activeCount})`],
                                            ['inactive', `Inactive (${inactiveCount})`],
                                        ] as const).map(([key, label]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setStatusFilter(key)}
                                                className={cn(
                                                    'rounded-md px-2.5 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                                                    statusFilter === key
                                                        ? 'bg-accent text-accent-foreground border border-primary/30'
                                                        : 'text-muted-foreground hover:text-foreground',
                                                )}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            }
                        >
                            {/* Search & Team Filter Bar */}
                            <div className="flex flex-col gap-2.5 border-b border-border bg-muted/25 px-5 py-3 sm:flex-row sm:items-center">
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                    <Input
                                        type="search"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Search by name, ID, email, team, or role…"
                                        aria-label="Search employees"
                                        className="h-9 pl-9 text-xs"
                                    />
                                </div>
                                <select
                                    value={teamFilter}
                                    onChange={(e) => setTeamFilter(e.target.value)}
                                    aria-label="Filter by team"
                                    className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    <option value="all">All teams</option>
                                    {teamNames.map((name) => (
                                        <option key={name} value={name}>{name}</option>
                                    ))}
                                    <option value="unassigned">Unassigned</option>
                                </select>
                            </div>

                            {filteredEmployees.length === 0 ? (
                                <EmptyState
                                    icon={<Users className="size-5" aria-hidden="true" />}
                                    title={searchTerm || statusFilter !== 'all' || teamFilter !== 'all' ? 'No matching employees' : 'No employees yet'}
                                    description="Adjust your search or filters, or add a new employee."
                                    action={
                                        !searchTerm && statusFilter === 'all' && teamFilter === 'all' ? (
                                            <Button variant="gold" size="sm" onClick={handleAdd}>
                                                <UserPlus className="size-3.5" aria-hidden="true" />
                                                Add Employee
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                                <th scope="col" className="py-2.5 pl-5 pr-3">Employee</th>
                                                <th scope="col" className="hidden px-3 py-2.5 sm:table-cell">Team</th>
                                                <th scope="col" className="hidden px-3 py-2.5 md:table-cell">Role</th>
                                                <th scope="col" className="px-3 py-2.5">Status</th>
                                                <th scope="col" className="py-2.5 pl-2 pr-5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {filteredEmployees.map((emp) => {
                                                const isSelected = selectedEmployee?.employee_id === emp.employee_id
                                                return (
                                                    <tr
                                                        key={emp.employee_id}
                                                        onClick={() => setSelectedEmployeeId(emp.employee_id)}
                                                        className={cn(
                                                            'cursor-pointer transition-colors',
                                                            isSelected ? 'cohesance-row-selected' : 'hover:bg-muted/25',
                                                            !emp.is_active && 'opacity-75',
                                                        )}
                                                    >
                                                        <th scope="row" className="py-3 pl-5 pr-3 text-left font-normal">
                                                            <div className="flex items-center gap-3">
                                                                <EmployeeAvatar name={emp.name} size="sm" active={emp.is_active} />
                                                                <div className="min-w-0">
                                                                    <p className="truncate font-semibold text-foreground">{emp.name}</p>
                                                                    <p className="truncate font-mono text-[0.6875rem] text-muted-foreground">
                                                                        EMP-{String(emp.employee_id).padStart(4, '0')} · {emp.email}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </th>
                                                        <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell">
                                                            {emp.Teams?.team_name || <span className="italic">Unassigned</span>}
                                                        </td>
                                                        <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">
                                                            {emp.JobTitles?.title_name || '—'}
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            <StatusPill tone={emp.is_active ? 'positive' : 'negative'} dot>
                                                                {emp.is_active ? 'Active' : 'Inactive'}
                                                            </StatusPill>
                                                        </td>
                                                        <td className="py-3 pl-2 pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                                                            <div className="inline-flex items-center gap-1">
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="h-8 px-2 text-xs xl:hidden"
                                                                    onClick={() => {
                                                                        setViewingEmployee(emp)
                                                                        setViewOpen(true)
                                                                    }}
                                                                >
                                                                    View
                                                                </Button>
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${emp.name}`}>
                                                                            <MoreHorizontal className="size-4" aria-hidden="true" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end" className="w-44">
                                                                        <DropdownMenuItem
                                                                            onClick={() => {
                                                                                setSelectedEmployeeId(emp.employee_id)
                                                                                setViewingEmployee(emp)
                                                                                setViewOpen(true)
                                                                            }}
                                                                        >
                                                                            View full profile
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem onClick={() => handleEdit(emp)}>
                                                                            <Edit className="mr-2 size-4" aria-hidden="true" />
                                                                            Edit details
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuSeparator />
                                                                        {emp.is_active ? (
                                                                            <DropdownMenuItem
                                                                                onClick={() => setDeactivateDialog({ open: true, employee: emp })}
                                                                                className="text-destructive focus:text-destructive"
                                                                            >
                                                                                <UserX className="mr-2 size-4" aria-hidden="true" />
                                                                                Deactivate
                                                                            </DropdownMenuItem>
                                                                        ) : (
                                                                            <DropdownMenuItem
                                                                                onClick={() => setActivateDialog({ open: true, employee: emp })}
                                                                                className="text-attendance-positive focus:text-attendance-positive"
                                                                            >
                                                                                <UserCheck className="mr-2 size-4" aria-hidden="true" />
                                                                                Reactivate
                                                                            </DropdownMenuItem>
                                                                        )}
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </SectionPanel>

                        {/* Desktop Master-Detail Inspector */}
                        <div className="hidden xl:block">
                            {selectedEmployee ? (
                                <EmployeeInspector
                                    key={selectedEmployee.employee_id}
                                    employee={selectedEmployee}
                                    approverName={approverMap.get(selectedEmployee.employee_id) ?? null}
                                    managers={(structures ?? [])
                                        .filter((s) => s.employee_id === selectedEmployee.employee_id)
                                        .map((s) => ({
                                            id: s.structure_id,
                                            name: s.Manager?.name || `Employee #${s.reports_to_employee_id}`,
                                            relType: s.RelationshipType?.type_name || 'Reports to',
                                            isAttendance: !!s.RelationshipType?.used_for_attendance,
                                        }))}
                                    directReportsCount={(structures ?? []).filter((s) => s.reports_to_employee_id === selectedEmployee.employee_id).length}
                                    onEdit={handleEdit}
                                    onDeactivate={(emp) => setDeactivateDialog({ open: true, employee: emp })}
                                    onReactivate={(emp) => setActivateDialog({ open: true, employee: emp })}
                                />
                            ) : (
                                <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                                    Select an employee to inspect details.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </PeopleShell>

            <EmployeeForm open={formOpen} onOpenChange={setFormOpen} employee={editingEmployee} />

            <EmployeeProfileCard
                open={viewOpen}
                onOpenChange={setViewOpen}
                employee={viewingEmployee}
                onEdit={handleEdit}
                onDeactivate={(emp) => setDeactivateDialog({ open: true, employee: emp })}
                onReactivate={(emp) => setActivateDialog({ open: true, employee: emp })}
            />

            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Employee</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate{' '}
                            <strong className="text-foreground">{deactivateDialog.employee?.name}</strong>? They will no longer be able to access the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-destructive text-white hover:bg-destructive/90">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog
                open={activateDialog.open}
                onOpenChange={(open) => setActivateDialog({ ...activateDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reactivate Employee</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to reactivate{' '}
                            <strong className="text-foreground">{activateDialog.employee?.name}</strong>? They will regain access to Cohesance.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleActivate} className="cohesance-gold-cta">
                            Reactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
