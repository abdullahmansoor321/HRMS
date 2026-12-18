'use client'

import { useMemo, useState } from 'react'
import { CheckSquare, Crown, Plus, Search, User, UserCheck, UserCog, X } from 'lucide-react'
import {
    EmployeeAvatar,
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
import { Checkbox } from '@/components/ui/checkbox'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useEmployeeRoles } from '@/hooks/useEmployeeRoles'
import { useEmployees } from '@/hooks/useEmployees'
import { useRoles } from '@/hooks/useRoles'
import { cn } from '@/lib/utils'

function roleTone(roleName: string): SemanticTone {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return 'gold'
        case 'approver':
            return 'positive'
        default:
            return 'neutral'
    }
}

function getRoleIcon(roleName: string) {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return Crown
        case 'approver':
            return UserCheck
        default:
            return User
    }
}

export function AssignRoleManagement() {
    const { employeeRoles, isLoading, error, assignRole, revokeRole } = useEmployeeRoles()
    const { employees } = useEmployees()
    const { roles } = useRoles()
    const [open, setOpen] = useState(false)
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])
    const [selectedRoleId, setSelectedRoleId] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [dialogSearchTerm, setDialogSearchTerm] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [revokeDialog, setRevokeDialog] = useState<{
        open: boolean
        assignment: { employee_role_id: number; name: string; role: string } | null
    }>({ open: false, assignment: null })

    const filteredDialogEmployees = useMemo(() => {
        if (!employees) return []
        return employees.filter(
            (emp) =>
                emp.name.toLowerCase().includes(dialogSearchTerm.toLowerCase())
                || emp.email.toLowerCase().includes(dialogSearchTerm.toLowerCase()),
        )
    }, [employees, dialogSearchTerm])

    const handleToggleEmployee = (employeeId: number) => {
        setSelectedEmployeeIds((prev) =>
            prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId],
        )
    }

    const handleSelectAll = () => {
        if (selectedEmployeeIds.length === filteredDialogEmployees.length) {
            setSelectedEmployeeIds([])
        } else {
            setSelectedEmployeeIds(filteredDialogEmployees.map((emp) => emp.employee_id))
        }
    }

    const handleAssign = async () => {
        if (selectedEmployeeIds.length > 0 && selectedRoleId) {
            setIsAssigning(true)
            try {
                await Promise.all(
                    selectedEmployeeIds.map((employeeId) =>
                        assignRole.mutateAsync({
                            employee_id: employeeId,
                            role_id: parseInt(selectedRoleId, 10),
                        }),
                    ),
                )
                setOpen(false)
                setSelectedEmployeeIds([])
                setSelectedRoleId('')
                setDialogSearchTerm('')
            } finally {
                setIsAssigning(false)
            }
        }
    }

    const handleCloseDialog = () => {
        setOpen(false)
        setSelectedEmployeeIds([])
        setSelectedRoleId('')
        setDialogSearchTerm('')
    }

    const handleRevoke = async () => {
        if (revokeDialog.assignment) {
            await revokeRole.mutateAsync(revokeDialog.assignment.employee_role_id)
            setRevokeDialog({ open: false, assignment: null })
        }
    }

    const groupedByEmployee = employeeRoles?.reduce(
        (acc, er) => {
            const key = er.employee_id
            if (!acc[key]) {
                acc[key] = {
                    employee_id: er.employee_id,
                    name: er.Employees.name,
                    email: er.Employees.email,
                    roles: [],
                }
            }
            acc[key].roles.push({
                employee_role_id: er.employee_role_id,
                role_id: er.role_id,
                role_name: er.Roles.role_name,
            })
            return acc
        },
        {} as Record<
            number,
            {
                employee_id: number
                name: string
                email: string
                roles: { employee_role_id: number; role_id: number; role_name: string }[]
            }
        >,
    )

    const filteredEmployees = Object.values(groupedByEmployee || {}).filter(
        (emp) =>
            emp.name.toLowerCase().includes(searchTerm.toLowerCase())
            || emp.email.toLowerCase().includes(searchTerm.toLowerCase())
            || emp.roles.some((r) => r.role_name.toLowerCase().includes(searchTerm.toLowerCase())),
    )

    const totalAssignments = employeeRoles?.length ?? 0
    const uniqueEmployees = Object.keys(groupedByEmployee || {}).length

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Role Assignments" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load role assignments.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Role Assignments"
                    meta={
                        <>
                            <span>{totalAssignments} assignments</span>
                            <span aria-hidden="true">·</span>
                            <span>{uniqueEmployees} employees</span>
                        </>
                    }
                    actions={
                        <Button variant="gold" className="h-10" onClick={() => setOpen(true)}>
                            <Plus className="size-4" aria-hidden="true" />
                            Assign Role
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="role-assignments-heading"
                    title="Access control matrix"
                    count={filteredEmployees.length}
                    action={
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <Input
                                type="search"
                                placeholder="Search name, email, or role…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-9 pl-9 text-xs"
                            />
                        </div>
                    }
                >
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                        </div>
                    ) : filteredEmployees.length === 0 ? (
                        <EmptyState
                            icon={<UserCog className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No employees match your search' : 'No role assignments yet'}
                            description="Assign roles to grant Admin or Approver access."
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={() => setOpen(true)}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Assign Role
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Employee</th>
                                        <th scope="col" className="py-3 pl-3 pr-5">Assigned Roles</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredEmployees.map((emp) => {
                                        const roleNames = emp.roles.map((r) => r.role_name.toLowerCase())
                                        const rolesToRender = [...emp.roles]
                                        if (!roleNames.includes('employee')) {
                                            rolesToRender.unshift({
                                                employee_role_id: 0,
                                                role_id: -1,
                                                role_name: 'Employee',
                                            })
                                        }

                                        return (
                                            <tr key={emp.employee_id} className="hover:bg-muted/25">
                                                <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-normal">
                                                    <div className="flex items-center gap-3">
                                                        <EmployeeAvatar name={emp.name} size="sm" />
                                                        <div>
                                                            <p className="font-semibold text-foreground">{emp.name}</p>
                                                            <p className="text-xs text-muted-foreground">{emp.email}</p>
                                                        </div>
                                                    </div>
                                                </th>
                                                <td className="py-3.5 pl-3 pr-5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {rolesToRender.map((role) => {
                                                            const Icon = getRoleIcon(role.role_name)
                                                            const isDefault = role.role_name.toLowerCase() === 'employee'
                                                            return (
                                                                <span
                                                                    key={role.employee_role_id || `default-${emp.employee_id}`}
                                                                    className="inline-flex items-center gap-1"
                                                                >
                                                                    <StatusPill tone={roleTone(role.role_name)}>
                                                                        <Icon className="size-3" aria-hidden="true" />
                                                                        {role.role_name}
                                                                    </StatusPill>
                                                                    {!isDefault && (
                                                                        <button
                                                                            type="button"
                                                                            aria-label={`Revoke ${role.role_name} from ${emp.name}`}
                                                                            title={`Revoke ${role.role_name}`}
                                                                            onClick={() =>
                                                                                setRevokeDialog({
                                                                                    open: true,
                                                                                    assignment: {
                                                                                        employee_role_id: role.employee_role_id,
                                                                                        name: emp.name,
                                                                                        role: role.role_name,
                                                                                    },
                                                                                })
                                                                            }
                                                                            className="grid size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-attendance-negative-surface hover:text-attendance-negative focus-visible:outline-2 focus-visible:outline-ring"
                                                                        >
                                                                            <X className="size-3.5" aria-hidden="true" />
                                                                        </button>
                                                                    )}
                                                                </span>
                                                            )
                                                        })}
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
            </div>

            <Dialog open={open} onOpenChange={handleCloseDialog}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Assign Role to Employees</DialogTitle>
                        <DialogDescription>
                            Select a role and one or more employees to grant access.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="role">Role to Assign</Label>
                            <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles?.map((role) => {
                                        const Icon = getRoleIcon(role.role_name)
                                        return (
                                            <SelectItem key={role.role_id} value={role.role_id.toString()}>
                                                <div className="flex items-center gap-2">
                                                    <Icon className="size-4" />
                                                    <span>{role.role_name}</span>
                                                </div>
                                            </SelectItem>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Select Employees</Label>
                                {selectedEmployeeIds.length > 0 && (
                                    <StatusPill tone="gold">{selectedEmployeeIds.length} selected</StatusPill>
                                )}
                            </div>

                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    placeholder="Search employees…"
                                    value={dialogSearchTerm}
                                    onChange={(e) => setDialogSearchTerm(e.target.value)}
                                    className="h-9 pl-9 text-xs"
                                />
                            </div>

                            <button
                                type="button"
                                className="flex w-full items-center gap-3 rounded-lg border border-border bg-muted/40 p-2.5 text-left hover:bg-muted/60"
                                onClick={handleSelectAll}
                            >
                                <Checkbox
                                    checked={filteredDialogEmployees.length > 0 && selectedEmployeeIds.length === filteredDialogEmployees.length}
                                />
                                <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <CheckSquare className="size-4 text-primary" aria-hidden="true" />
                                    Select All ({filteredDialogEmployees.length})
                                </span>
                            </button>

                            <ScrollArea className="h-[200px] rounded-lg border border-border">
                                <div className="space-y-1 p-2">
                                    {filteredDialogEmployees.length > 0 ? (
                                        filteredDialogEmployees.map((emp) => {
                                            const isSelected = selectedEmployeeIds.includes(emp.employee_id)
                                            return (
                                                <div
                                                    key={emp.employee_id}
                                                    className={cn(
                                                        'flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition-colors',
                                                        isSelected
                                                            ? 'border-primary/35 bg-accent/55'
                                                            : 'border-transparent hover:bg-muted/40',
                                                    )}
                                                    onClick={() => handleToggleEmployee(emp.employee_id)}
                                                >
                                                    <Checkbox checked={isSelected} />
                                                    <EmployeeAvatar name={emp.name} size="sm" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-medium text-foreground">{emp.name}</p>
                                                        <p className="truncate text-xs text-muted-foreground">{emp.email}</p>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <p className="py-8 text-center text-sm text-muted-foreground">No employees found</p>
                                    )}
                                </div>
                            </ScrollArea>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                        <Button
                            variant="gold"
                            onClick={handleAssign}
                            disabled={selectedEmployeeIds.length === 0 || !selectedRoleId || isAssigning}
                        >
                            {isAssigning
                                ? `Assigning to ${selectedEmployeeIds.length}…`
                                : `Assign to ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={revokeDialog.open} onOpenChange={(open) => setRevokeDialog({ ...revokeDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Revoke Role</AlertDialogTitle>
                        <AlertDialogDescription>
                            Remove the <strong className="text-foreground">{revokeDialog.assignment?.role}</strong> role from{' '}
                            <strong className="text-foreground">{revokeDialog.assignment?.name}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRevoke} className="bg-destructive text-white hover:bg-destructive/90">
                            Revoke Role
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
