'use client'

import { useState } from 'react'
import { useEmployees, EmployeeWithRelations } from '@/hooks/useEmployees'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmployeeForm } from './EmployeeForm'
import { EmployeeProfileCard } from './EmployeeProfileCard'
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
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Search,
    UserPlus,
    Edit,
    UserX,
    UserCheck,
    MoreHorizontal,
    Eye,
    Users,
    Filter,
    CheckCircle2,
    XCircle,
    Mail,
    Building2,
    Briefcase
} from 'lucide-react'
import { cn } from '@/lib/utils'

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

export function EmployeeList() {
    const { employees, isLoading, error, deactivateEmployee, activateEmployee } = useEmployees()
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
    const [formOpen, setFormOpen] = useState(false)
    const [editingEmployee, setEditingEmployee] = useState<EmployeeWithRelations | null>(null)
    const [viewOpen, setViewOpen] = useState(false)
    const [viewingEmployee, setViewingEmployee] = useState<EmployeeWithRelations | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{
        open: boolean
        employee: EmployeeWithRelations | null
    }>({ open: false, employee: null })
    const [activateDialog, setActivateDialog] = useState<{
        open: boolean
        employee: EmployeeWithRelations | null
    }>({ open: false, employee: null })

    const handleEdit = (employee: EmployeeWithRelations) => {
        setEditingEmployee(employee)
        setFormOpen(true)
    }

    const handleView = (employee: EmployeeWithRelations) => {
        setViewingEmployee(employee)
        setViewOpen(true)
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

    const filteredEmployees = employees?.filter((emp) => {
        const matchesSearch =
            emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.Teams?.team_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.JobTitles?.title_name.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'active' && emp.is_active) ||
            (statusFilter === 'inactive' && !emp.is_active)

        return matchesSearch && matchesStatus
    })

    const activeCount = employees?.filter(e => e.is_active).length || 0
    const inactiveCount = employees?.filter(e => !e.is_active).length || 0

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">
                            Failed to load employees
                        </p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Please check your permissions and try again.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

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
                        <Skeleton className="h-16 w-full bg-muted/50" />
                        <Skeleton className="h-16 w-full bg-muted/50" />
                        <Skeleton className="h-16 w-full bg-muted/50" />
                        <Skeleton className="h-16 w-full bg-muted/50" />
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
                            <div className="h-11 w-11 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <Users className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Employees</CardTitle>
                                <CardDescription className="text-sm">
                                    {activeCount} active • {inactiveCount} inactive
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-600/25">
                            <UserPlus className="mr-2 h-4 w-4" />
                            Add Employee
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search and Filters */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by name, email, team, or job title..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant={statusFilter === 'all' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setStatusFilter('all')}
                                className={cn(
                                    "rounded-full transition-all",
                                    statusFilter === 'all' ? "bg-foreground text-background" : "border-border/50"
                                )}
                            >
                                All
                            </Button>
                            <Button
                                variant={statusFilter === 'active' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setStatusFilter('active')}
                                className={cn(
                                    "rounded-full transition-all",
                                    statusFilter === 'active' ? "bg-emerald-600 hover:bg-emerald-700" : "border-border/50"
                                )}
                            >
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                                Active
                            </Button>
                            <Button
                                variant={statusFilter === 'inactive' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setStatusFilter('inactive')}
                                className={cn(
                                    "rounded-full transition-all",
                                    statusFilter === 'inactive' ? "bg-muted-foreground" : "border-border/50"
                                )}
                            >
                                <XCircle className="mr-1 h-3 w-3" />
                                Inactive
                            </Button>
                        </div>
                    </div>

                    {/* Employee Grid/List */}
                    {filteredEmployees && filteredEmployees.length > 0 ? (
                        <div className="grid gap-3">
                            {filteredEmployees.map((employee) => (
                                <div
                                    key={employee.employee_id}
                                    className={cn(
                                        "group flex items-center gap-4 p-4 rounded-xl border transition-all duration-200 hover:shadow-md",
                                        employee.is_active
                                            ? "bg-card border-border/50 hover:border-primary/30"
                                            : "bg-muted/30 border-border/50 opacity-75"
                                    )}
                                >
                                    {/* Avatar */}
                                    <div className={cn(
                                        "h-12 w-12 rounded-xl flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 shadow-sm",
                                        getColorFromString(employee.name)
                                    )}>
                                        {getInitials(employee.name)}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-4">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-semibold text-foreground truncate tracking-tight">{employee.name}</p>
                                                {employee.is_active ? (
                                                    <span className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" title="Active" />
                                                ) : (
                                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Inactive</Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground truncate flex items-center gap-1">
                                                <Mail className="h-3 w-3" />
                                                {employee.email}
                                            </p>
                                        </div>

                                        <div className="hidden md:block min-w-0">
                                            {employee.JobTitles ? (
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                                    <Briefcase className="h-3.5 w-3.5" />
                                                    <span className="truncate">{employee.JobTitles.title_name}</span>
                                                </div>
                                            ) : (
                                                <span className="text-sm text-muted-foreground/50">No job title</span>
                                            )}
                                        </div>

                                        <div className="hidden md:block min-w-0">
                                            {employee.Teams ? (
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                                    <Building2 className="h-3.5 w-3.5" />
                                                    <span className="truncate">{employee.Teams.team_name}</span>
                                                </div>
                                            ) : (
                                                <span className="text-sm text-muted-foreground/50">No team</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Mobile Info */}
                                    <div className="md:hidden text-xs text-muted-foreground space-y-1">
                                        {employee.JobTitles && (
                                            <Badge variant="outline" className="text-[10px]">
                                                {employee.JobTitles.title_name}
                                            </Badge>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleView(employee)}
                                            className="h-9 px-3 rounded-lg"
                                        >
                                            <Eye className="mr-2 h-4 w-4" />
                                            <span className="hidden sm:inline">View</span>
                                        </Button>

                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-9 w-9 p-0"
                                                >
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-48">
                                                <DropdownMenuItem onClick={() => handleEdit(employee)}>
                                                    <Edit className="mr-2 h-4 w-4" />
                                                    Edit Details
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {employee.is_active ? (
                                                    <DropdownMenuItem
                                                        onClick={() => setDeactivateDialog({ open: true, employee })}
                                                        className="text-red-600 focus:text-red-600"
                                                    >
                                                        <UserX className="mr-2 h-4 w-4" />
                                                        Deactivate
                                                    </DropdownMenuItem>
                                                ) : (
                                                    <DropdownMenuItem
                                                        onClick={() => setActivateDialog({ open: true, employee })}
                                                        className="text-emerald-600 focus:text-emerald-600"
                                                    >
                                                        <UserCheck className="mr-2 h-4 w-4" />
                                                        Reactivate
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Users className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm || statusFilter !== 'all'
                                    ? 'No employees match your filters'
                                    : 'No employees yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm || statusFilter !== 'all'
                                    ? 'Try adjusting your search or filter criteria'
                                    : 'Add your first employee to get started'}
                            </p>
                            {!searchTerm && statusFilter === 'all' && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <UserPlus className="mr-2 h-4 w-4" />
                                    Add Employee
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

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
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <UserX className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Deactivate Employee</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to deactivate{' '}
                            <strong className="text-foreground">{deactivateDialog.employee?.name}</strong>?
                            They will no longer be able to access the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeactivate}
                            className="bg-red-600 hover:bg-red-700 rounded-lg"
                        >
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
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                                <UserCheck className="h-5 w-5 text-emerald-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Reactivate Employee</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to reactivate{' '}
                            <strong className="text-foreground">{activateDialog.employee?.name}</strong>?
                            They will regain access to the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleActivate}
                            className="bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                        >
                            Reactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
