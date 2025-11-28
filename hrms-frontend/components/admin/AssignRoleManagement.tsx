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
import { UserCheck, Trash2, Search, Shield } from 'lucide-react'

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

    const getRoleBadgeColor = (roleName: string) => {
        switch (roleName.toLowerCase()) {
            case 'admin':
                return 'bg-red-100 text-red-700 border-red-200'
            case 'approver':
                return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'employee':
                return 'bg-green-100 text-green-700 border-green-200'
            default:
                return 'bg-gray-100 text-gray-700 border-gray-200'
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
            emp.email.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Employee Role Assignments</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Employee Role Assignments</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">Failed to load role assignments.</p>
                        <p className="text-xs text-gray-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Employee Role Assignments</CardTitle>
                            <CardDescription>
                                Manage which roles are assigned to each employee ({employeeRoles?.length || 0} assignments)
                            </CardDescription>
                        </div>
                        <Button onClick={() => setOpen(true)}>
                            <UserCheck className="mr-2 h-4 w-4" />
                            Assign Role
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Search */}
                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                            placeholder="Search employees..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    {filteredEmployees.length > 0 ? (
                        <div className="space-y-3">
                            {filteredEmployees.map((emp) => (
                                <div
                                    key={emp.employee_id}
                                    className="flex items-center justify-between p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                                >
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-900">{emp.name}</p>
                                        <p className="text-sm text-gray-600">{emp.email}</p>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {emp.roles.map((role) => (
                                                <div
                                                    key={role.employee_role_id}
                                                    className="flex items-center gap-1"
                                                >
                                                    <Badge
                                                        variant="outline"
                                                        className={getRoleBadgeColor(role.role_name)}
                                                    >
                                                        <Shield className="h-3 w-3 mr-1" />
                                                        {role.role_name}
                                                    </Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-5 w-5 p-0 text-red-600 hover:text-red-700"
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
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <UserCheck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">
                                {searchTerm
                                    ? 'No employees match your search.'
                                    : 'No role assignments yet. Start by assigning roles to employees.'}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Assign Role Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Assign Role to Employee</DialogTitle>
                        <DialogDescription>
                            Select an employee and the role you want to assign.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="employee">Employee</Label>
                            <Select
                                value={selectedEmployeeId}
                                onValueChange={setSelectedEmployeeId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees?.map((emp) => (
                                        <SelectItem
                                            key={emp.employee_id}
                                            value={emp.employee_id.toString()}
                                        >
                                            {emp.name} ({emp.email})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="role">Role</Label>
                            <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles?.map((role) => (
                                        <SelectItem
                                            key={role.role_id}
                                            value={role.role_id.toString()}
                                        >
                                            {role.role_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleAssign}
                            disabled={!selectedEmployeeId || !selectedRoleId || assignRole.isPending}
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
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Revoke Role Assignment</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to remove the <strong>{revokeDialog.assignment?.role}</strong>{' '}
                            role from <strong>{revokeDialog.assignment?.name}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleRevoke}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Revoke
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
