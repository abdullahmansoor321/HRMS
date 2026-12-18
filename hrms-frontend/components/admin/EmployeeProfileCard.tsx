'use client'

import { useMemo } from 'react'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import {
    Briefcase,
    Building2,
    Calendar,
    Clock,
    Edit,
    Mail,
    Phone,
    Shield,
    UserCheck,
    UserX,
} from 'lucide-react'
import { EmployeeAvatar, StatusPill } from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { EmployeeWithRelations, useEmployees } from '@/hooks/useEmployees'
import { useReportingStructure } from '@/hooks/useReportingStructure'
import { attendanceShortDate, isAttendanceDate } from '@/lib/attendance-day'

interface EmployeeProfileCardProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    employee: EmployeeWithRelations | null
    onEdit?: (employee: EmployeeWithRelations) => void
    onDeactivate?: (employee: EmployeeWithRelations) => void
    onReactivate?: (employee: EmployeeWithRelations) => void
}

function formatDate(dateStr: string | null | undefined) {
    if (!dateStr) return 'Not set'
    const day = dateStr.slice(0, 10)
    return isAttendanceDate(day) ? attendanceShortDate(day) : dateStr
}

export function EmployeeProfileCard({
    open,
    onOpenChange,
    employee,
    onEdit,
    onDeactivate,
    onReactivate,
}: EmployeeProfileCardProps) {
    const { structures } = useReportingStructure()
    const { employees } = useEmployees()

    const approverInfo = useMemo(() => {
        if (!employee || !structures || !employees) return null
        const approverRelation = structures.find(
            (s) => s.employee_id === employee.employee_id && s.RelationshipType?.used_for_attendance === true,
        )
        if (!approverRelation) return null
        const approver = employees.find((e) => e.employee_id === approverRelation.reports_to_employee_id)
        return approver ? { name: approver.name, email: approver.email } : null
    }, [employee, structures, employees])

    if (!employee) return null

    const contactNo = employee.contact_no

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border border-border bg-card p-0 sm:max-w-[32rem]">
                <VisuallyHidden>
                    <DialogTitle>{employee.name} — Employee Profile</DialogTitle>
                </VisuallyHidden>

                <div className="cohesance-hero-band border-b border-border p-6">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-4">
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

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="size-3.5 text-primary" aria-hidden="true" />
                            {employee.JobTitles?.title_name || 'No title'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Building2 className="size-3.5 text-primary" aria-hidden="true" />
                            {employee.Teams?.team_name || 'Unassigned'}
                        </span>
                    </div>
                </div>

                <dl className="divide-y divide-border text-sm">
                    <div className="flex items-center justify-between gap-4 px-6 py-3">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Mail className="size-3.5" aria-hidden="true" />
                            Email
                        </dt>
                        <dd className="truncate font-medium text-foreground">{employee.email}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-6 py-3">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Phone className="size-3.5" aria-hidden="true" />
                            Phone
                        </dt>
                        <dd className="font-mono text-xs text-foreground">{contactNo || 'Not set'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-6 py-3">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="size-3.5" aria-hidden="true" />
                            Joined
                        </dt>
                        <dd className="tabular-nums text-foreground">{formatDate(employee.joined_at)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-6 py-3">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="size-3.5" aria-hidden="true" />
                            Attendance policy
                        </dt>
                        <dd className="text-right font-medium text-foreground">
                            {employee.AttendancePolicies?.policy_name || 'Team Default'}
                            {employee.AttendancePolicies?.base_required_hours && (
                                <span className="block text-xs font-normal text-muted-foreground">
                                    {employee.AttendancePolicies.base_required_hours}h required/day
                                </span>
                            )}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-6 py-3">
                        <dt className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <Shield className="size-3.5" aria-hidden="true" />
                            Attendance approver
                        </dt>
                        <dd className="text-right font-medium text-foreground">
                            {approverInfo?.name || 'Not assigned'}
                            {approverInfo?.email && (
                                <span className="block text-xs font-normal text-muted-foreground">{approverInfo.email}</span>
                            )}
                        </dd>
                    </div>
                </dl>

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-muted/30 px-6 py-4">
                    <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                    {employee.is_active && onDeactivate && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                onOpenChange(false)
                                onDeactivate(employee)
                            }}
                            className="text-attendance-warning"
                        >
                            <UserX className="size-3.5" aria-hidden="true" />
                            Deactivate
                        </Button>
                    )}
                    {!employee.is_active && onReactivate && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                onOpenChange(false)
                                onReactivate(employee)
                            }}
                            className="text-attendance-positive"
                        >
                            <UserCheck className="size-3.5" aria-hidden="true" />
                            Reactivate
                        </Button>
                    )}
                    {onEdit && (
                        <Button
                            variant="gold"
                            size="sm"
                            onClick={() => {
                                onOpenChange(false)
                                onEdit(employee)
                            }}
                        >
                            <Edit className="size-3.5" aria-hidden="true" />
                            Edit Profile
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
