'use client'

import { useState, useMemo } from 'react'
import { useEmployeeRoles } from '@/hooks/useEmployeeRoles'
import { useEmployees } from '@/hooks/useEmployees'
import { useRoles } from '@/hooks/useRoles'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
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
import { ScrollArea } from '@/components/ui/scroll-area'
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
    Mail,
    Users,
    CheckSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Role badge styling - dark mode compatible
const getRoleBadgeStyle = (roleName: string) => {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return 'bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30'
        case 'approver':
            return 'bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/30'
        case 'employee':
            return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30'
        default:
            return 'bg-muted/50 text-muted-foreground border-border/50 hover:bg-muted'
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
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])
    const [selectedRoleId, setSelectedRoleId] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [dialogSearchTerm, setDialogSearchTerm] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [revokeDialog, setRevokeDialog] = useState<{
        open: boolean
        assignment: { employee_role_id: number; name: string; role: string } | null
    }>({ open: false, assignment: null })

    // Filter employees in dialog based on search
    const filteredDialogEmployees = useMemo(() => {
        if (!employees) return []
        return employees.filter(
            emp =>
                emp.name.toLowerCase().includes(dialogSearchTerm.toLowerCase()) ||
                emp.email.toLowerCase().includes(dialogSearchTerm.toLowerCase())
        )
    }, [employees, dialogSearchTerm])

    const handleToggleEmployee = (employeeId: number) => {
        setSelectedEmployeeIds(prev =>
            prev.includes(employeeId)
                ? prev.filter(id => id !== employeeId)
                : [...prev, employeeId]
        )
    }

    const handleSelectAll = () => {
        if (selectedEmployeeIds.length === filteredDialogEmployees.length) {
            setSelectedEmployeeIds([])
        } else {
            setSelectedEmployeeIds(filteredDialogEmployees.map(emp => emp.employee_id))
        }
    }

    const handleAssign = async () => {
        if (selectedEmployeeIds.length > 0 && selectedRoleId) {
            setIsAssigning(true)
            try {
                // Assign role to all selected employees
                await Promise.all(
                    selectedEmployeeIds.map(employeeId =>
                        assignRole.mutateAsync({
                            employee_id: employeeId,
                            role_id: parseInt(selectedRoleId),
                        })
                    )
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
            <Card className="glass-card border-border/50">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl bg-muted/50" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40 bg-muted/50" />
                            <Skeleton className="h-4 w-60 bg-muted/50" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full rounded-xl bg-muted/50" />
                        <Skeleton className="h-20 w-full rounded-xl bg-muted/50" />
                        <Skeleton className="h-20 w-full rounded-xl bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load role assignments</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="glass-card border-border/50">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
                                <UserCheck className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Role Assignments</CardTitle>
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
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, email, or role..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                        />
                    </div>

                    {filteredEmployees.length > 0 ? (
                        <div className="space-y-3">
                            {filteredEmployees.map((emp) => (
                                <div
                                    key={emp.employee_id}
                                    className="group flex items-center gap-4 p-4 bg-card border border-border/50 rounded-xl hover:border-blue-500/30 hover:shadow-md transition-all duration-200"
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
                                        <p className="font-semibold text-foreground truncate">{emp.name}</p>
                                        <p className="text-sm text-muted-foreground truncate flex items-center gap-1">
                                            <Mail className="h-3 w-3" />
                                            {emp.email}
                                        </p>
                                    </div>

                                    {/* Roles */}
                                    <div className="flex flex-wrap gap-2 items-center">
                                        {(() => {
                                            // Ensure every employee shows the default "Employee" tag.
                                            const roleNames = emp.roles.map(r => r.role_name.toLowerCase())
                                            const rolesToRender = [...emp.roles]
                                            if (!roleNames.includes('employee')) {
                                                // Add a virtual role entry to display protected employee tag
                                                rolesToRender.unshift({
                                                    employee_role_id: 0,
                                                    role_id: -1,
                                                    role_name: 'Employee',
                                                })
                                            }

                                            return rolesToRender.map((role) => {
                                                const Icon = getRoleIcon(role.role_name)
                                                const isDefault = role.role_name.toLowerCase() === 'employee'

                                                return (
                                                    <div
                                                        key={role.employee_role_id || `default-${emp.employee_id}`}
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
                                                        {isDefault ? (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                disabled
                                                                title="Default role cannot be revoked"
                                                                className="h-6 w-6 p-0 text-muted-foreground rounded-full cursor-not-allowed"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-6 w-6 p-0 text-muted-foreground hover:text-red-400 hover:bg-red-500/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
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
                                                        )}
                                                    </div>
                                                )
                                            })
                                        })()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <UserCheck className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm
                                    ? 'No employees match your search'
                                    : 'No role assignments yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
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
            <Dialog open={open} onOpenChange={handleCloseDialog}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-cyan-500/20 rounded-xl flex items-center justify-center">
                                <Users className="h-5 w-5 text-cyan-400" />
                            </div>
                            <DialogTitle className="text-foreground">Assign Role to Employees</DialogTitle>
                        </div>
                        <DialogDescription>
                            Select one or more employees and the role you want to assign to them.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        {/* Role Selection First */}
                        <div className="space-y-2">
                            <Label htmlFor="role">Role to Assign</Label>
                            <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                <SelectTrigger className="bg-muted/50 focus:bg-background">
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

                        {/* Employee Selection */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Select Employees</Label>
                                {selectedEmployeeIds.length > 0 && (
                                    <Badge variant="secondary" className="text-xs">
                                        {selectedEmployeeIds.length} selected
                                    </Badge>
                                )}
                            </div>

                            {/* Search within dialog */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search employees..."
                                    value={dialogSearchTerm}
                                    onChange={(e) => setDialogSearchTerm(e.target.value)}
                                    className="pl-10 bg-muted/50 focus:bg-background"
                                />
                            </div>

                            {/* Select All */}
                            <div
                                className="flex items-center gap-3 p-2 bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors"
                                onClick={handleSelectAll}
                            >
                                <Checkbox
                                    checked={filteredDialogEmployees.length > 0 && selectedEmployeeIds.length === filteredDialogEmployees.length}
                                    className="data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600"
                                />
                                <div className="flex items-center gap-2">
                                    <CheckSquare className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm font-medium text-foreground">
                                        Select All ({filteredDialogEmployees.length})
                                    </span>
                                </div>
                            </div>

                            {/* Employee List */}
                            <ScrollArea className="h-[200px] border border-border/50 rounded-lg">
                                <div className="p-2 space-y-1">
                                    {filteredDialogEmployees.length > 0 ? (
                                        filteredDialogEmployees.map((emp) => {
                                            const isSelected = selectedEmployeeIds.includes(emp.employee_id)
                                            return (
                                                <div
                                                    key={emp.employee_id}
                                                    className={cn(
                                                        "flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors",
                                                        isSelected
                                                            ? "bg-cyan-500/20 border border-cyan-500/30"
                                                            : "hover:bg-muted/50 border border-transparent"
                                                    )}
                                                    onClick={() => handleToggleEmployee(emp.employee_id)}
                                                >
                                                    <Checkbox
                                                        checked={isSelected}
                                                        className="data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600"
                                                    />
                                                    <div className={cn(
                                                        "h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-semibold flex-shrink-0",
                                                        getColorFromString(emp.name)
                                                    )}>
                                                        {getInitials(emp.name)}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium text-foreground truncate">{emp.name}</p>
                                                        <p className="text-xs text-muted-foreground truncate">{emp.email}</p>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <div className="text-center py-8 text-muted-foreground text-sm">
                                            No employees found
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={handleCloseDialog} className="rounded-lg">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleAssign}
                            disabled={selectedEmployeeIds.length === 0 || !selectedRoleId || isAssigning}
                            className="bg-cyan-600 hover:bg-cyan-700 rounded-lg"
                        >
                            {isAssigning
                                ? `Assigning to ${selectedEmployeeIds.length}...`
                                : `Assign to ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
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
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Revoke Role</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to remove the <strong className="text-foreground">{revokeDialog.assignment?.role}</strong>{' '}
                            role from <strong className="text-foreground">{revokeDialog.assignment?.name}</strong>?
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
