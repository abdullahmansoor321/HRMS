'use client'

import { useState } from 'react'
import { useEmployeeRoles } from '@/hooks/useEmployeeRoles'
import { useEmployees } from '@/hooks/useEmployees'
import { useRoles } from '@/hooks/useRoles'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
import {
    UserCheck,
    Trash2,
    Search,
    Shield,
    XCircle,
    Plus,
    Crown,
    User,
    Mail
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Role badge styling
const getRoleBadgeStyle = (roleName: string) => {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'
        case 'approver':
            return 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200'
        case 'employee':
            return 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200'
        default:
            return 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
    }
}

const getRoleIcon = (roleName: string) => {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return Crown
        case 'approver':
            return UserCheck
        default:
            return User
    }
}

// Get initials from name
const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
}

// Generate consistent color from string
const getColorFromString = (str: string) => {
    const colors = [
        'bg-blue-500',
        'bg-indigo-500',
        'bg-purple-500',
        'bg-pink-500',
        'bg-red-500',
        'bg-orange-500',
        'bg-amber-500',
        'bg-emerald-500',
        'bg-teal-500',
        'bg-cyan-500',
    ]
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
}

export function AssignRoleManagement() {
    const { employeeRoles, isLoading, error, assignRole, revokeRole } = useEmployeeRoles()
    const { employees } = useEmployees()
    const { roles } = useRoles()
    const [open, setOpen] = useState(false)
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
    const [selectedRoleId, setSelectedRoleId] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [revokeDialog, setRevokeDialog] = useState<{
        open: boolean
        assignment: { employee_role_id: number; name: string; role: string } | null
    }>({ open: false, assignment: null })

    const handleAssign = async () => {
        if (selectedEmployeeId && selectedRoleId) {
            await assignRole.mutateAsync({
                employee_id: parseInt(selectedEmployeeId),
                role_id: parseInt(selectedRoleId),
            })
            setOpen(false)
            setSelectedEmployeeId('')
            setSelectedRoleId('')
        }
    }

    const handleRevoke = async () => {
        if (revokeDialog.assignment) {
            await revokeRole.mutateAsync(revokeDialog.assignment.employee_role_id)
            setRevokeDialog({ open: false, assignment: null })
        }
    }

    // Group assignments by employee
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
        >
    )

    const filteredEmployees = Object.values(groupedByEmployee || {}).filter(
        (emp) =>
            emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.roles.some(r => r.role_name.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    // Stats
    const totalAssignments = employeeRoles?.length || 0
    const uniqueEmployees = Object.keys(groupedByEmployee || {}).length

    if (isLoading) {
        return (
            <Card className="border-slate-200">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-4 w-60" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full rounded-xl" />
                        <Skeleton className="h-20 w-full rounded-xl" />
                        <Skeleton className="h-20 w-full rounded-xl" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-600 font-medium">Failed to load role assignments</p>
                        <p className="text-xs text-red-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
                                <UserCheck className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">Role Assignments</CardTitle>
                                <CardDescription className="text-sm">
                                    {totalAssignments} assignments • {uniqueEmployees} employees
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={() => setOpen(true)} className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 shadow-lg shadow-cyan-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Assign Role
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            placeholder="Search by name, email, or role..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                        />
                    </div>

                    {filteredEmployees.length > 0 ? (
                        <div className="space-y-3">
                            {filteredEmployees.map((emp) => (
                                <div
                                    key={emp.employee_id}
                                    className="group flex items-center gap-4 p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-200 hover:shadow-md transition-all duration-200"
                                >
                                    {/* Avatar */}
                                    <div className={cn(
                                        "h-12 w-12 rounded-xl flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm",
                                        getColorFromString(emp.name)
                                    )}>
                                        {getInitials(emp.name)}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-slate-900 truncate">{emp.name}</p>
                                        <p className="text-sm text-slate-500 truncate flex items-center gap-1">
                                            <Mail className="h-3 w-3" />
                                            {emp.email}
                                        </p>
                                    </div>

                                    {/* Roles */}
                                    <div className="flex flex-wrap gap-2 items-center">
                                        {emp.roles.map((role) => {
                                            const Icon = getRoleIcon(role.role_name)
                                            return (
                                                <div
                                                    key={role.employee_role_id}
                                                    className="flex items-center gap-1"
                                                >
                                                    <Badge
                                                        variant="outline"
                                                        className={cn(
                                                            "transition-colors cursor-default",
                                                            getRoleBadgeStyle(role.role_name)
                                                        )}
                                                    >
                                                        <Icon className="h-3 w-3 mr-1" />
                                                        {role.role_name}
                                                    </Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-6 w-6 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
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
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <UserCheck className="h-8 w-8 text-slate-400" />
                            </div>
                            <p className="text-slate-600 font-medium">
                                {searchTerm
                                    ? 'No employees match your search'
                                    : 'No role assignments yet'}
                            </p>
                            <p className="text-sm text-slate-500 mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Start by assigning roles to employees'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={() => setOpen(true)} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Assign Role
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Assign Role Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-cyan-100 rounded-xl flex items-center justify-center">
                                <UserCheck className="h-5 w-5 text-cyan-600" />
                            </div>
                            <DialogTitle>Assign Role</DialogTitle>
                        </div>
                        <DialogDescription>
                            Select an employee and the role you want to assign.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="employee">Employee</Label>
                            <Select
                                value={selectedEmployeeId}
                                onValueChange={setSelectedEmployeeId}
                            >
                                <SelectTrigger className="bg-slate-50 focus:bg-white">
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees?.map((emp) => (
                                        <SelectItem
                                            key={emp.employee_id}
                                            value={emp.employee_id.toString()}
                                        >
                                            <div className="flex items-center gap-2">
                                                <div className={cn(
                                                    "h-6 w-6 rounded-md flex items-center justify-center text-white text-xs font-semibold",
                                                    getColorFromString(emp.name)
                                                )}>
                                                    {getInitials(emp.name)}
                                                </div>
                                                <span>{emp.name}</span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Role</Label>
                            <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                <SelectTrigger className="bg-slate-50 focus:bg-white">
                                    <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles?.map((role) => {
                                        const Icon = getRoleIcon(role.role_name)
                                        return (
                                            <SelectItem
                                                key={role.role_id}
                                                value={role.role_id.toString()}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Icon className="h-4 w-4" />
                                                    <span>{role.role_name}</span>
                                                </div>
                                            </SelectItem>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setOpen(false)} className="rounded-lg">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleAssign}
                            disabled={!selectedEmployeeId || !selectedRoleId || assignRole.isPending}
                            className="bg-cyan-600 hover:bg-cyan-700 rounded-lg"
                        >
                            {assignRole.isPending ? 'Assigning...' : 'Assign Role'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Revoke Confirmation */}
            <AlertDialog
                open={revokeDialog.open}
                onOpenChange={(open) => setRevokeDialog({ ...revokeDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-100 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-600" />
                            </div>
                            <AlertDialogTitle>Revoke Role</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to remove the <strong className="text-slate-900">{revokeDialog.assignment?.role}</strong>{' '}
                            role from <strong className="text-slate-900">{revokeDialog.assignment?.name}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleRevoke}
                            className="bg-red-600 hover:bg-red-700 rounded-lg"
                        >
                            Revoke Role
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
