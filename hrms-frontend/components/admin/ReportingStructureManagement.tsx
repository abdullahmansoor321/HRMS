'use client'

import { useState } from 'react'
import { useReportingStructure } from '@/hooks/useReportingStructure'
import { useEmployees } from '@/hooks/useEmployees'
import { useRelationshipTypes } from '@/hooks/useRelationshipTypes'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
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
    Network,
    Trash2,
    Search,
    ArrowRight,
    Clock,
    Users,
    Plus,
    XCircle,
    UserCheck,
    ChevronRight,
    Mail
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

export function ReportingStructureManagement() {
    const { structures, isLoading, error, createStructure, deleteStructure } = useReportingStructure()
    const { employees } = useEmployees()
    const { relationshipTypes } = useRelationshipTypes()

    const [open, setOpen] = useState(false)
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
    const [selectedManagerId, setSelectedManagerId] = useState('')
    const [selectedRelationshipTypeId, setSelectedRelationshipTypeId] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        structure: { structure_id: number; employeeName: string; managerName: string } | null
    }>({ open: false, structure: null })

    const handleCreate = async () => {
        if (selectedEmployeeId && selectedManagerId && selectedRelationshipTypeId) {
            await createStructure.mutateAsync({
                employee_id: parseInt(selectedEmployeeId),
                reports_to_employee_id: parseInt(selectedManagerId),
                relationship_type_id: parseInt(selectedRelationshipTypeId),
            })
            setOpen(false)
            setSelectedEmployeeId('')
            setSelectedManagerId('')
            setSelectedRelationshipTypeId('')
        }
    }

    const handleDelete = async () => {
        if (deleteDialog.structure) {
            await deleteStructure.mutateAsync(deleteDialog.structure.structure_id)
            setDeleteDialog({ open: false, structure: null })
        }
    }

    // Filter structures based on search
    const filteredStructures = structures?.filter(
        (s) =>
            s.Employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.Employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.Manager.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.RelationshipType.type_name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Group by employee for better visualization
    const groupedByEmployee = filteredStructures?.reduce(
        (acc, s) => {
            const key = s.employee_id
            if (!acc[key]) {
                acc[key] = {
                    employee_id: s.employee_id,
                    name: s.Employee.name,
                    email: s.Employee.email,
                    managers: [],
                }
            }
            acc[key].managers.push({
                structure_id: s.structure_id,
                manager_id: s.reports_to_employee_id,
                manager_name: s.Manager.name,
                manager_email: s.Manager.email,
                relationship_type: s.RelationshipType.type_name,
                used_for_attendance: s.RelationshipType.used_for_attendance,
            })
            return acc
        },
        {} as Record<
            number,
            {
                employee_id: number
                name: string
                email: string
                managers: {
                    structure_id: number
                    manager_id: number
                    manager_name: string
                    manager_email: string
                    relationship_type: string
                    used_for_attendance: boolean
                }[]
            }
        >
    )

    // Stats
    const totalRelationships = structures?.length || 0
    const uniqueEmployees = Object.keys(groupedByEmployee || {}).length

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load reporting structures</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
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
                        <Skeleton className="h-24 w-full rounded-xl bg-muted/50" />
                        <Skeleton className="h-24 w-full rounded-xl bg-muted/50" />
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
                            <div className="h-11 w-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <Network className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Organization Structure</CardTitle>
                                <CardDescription className="text-sm">
                                    {totalRelationships} relationships • {uniqueEmployees} employees
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={() => setOpen(true)} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg shadow-indigo-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Relationship
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by employee, manager, or relationship type..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                        />
                    </div>

                    {groupedByEmployee && Object.keys(groupedByEmployee).length > 0 ? (
                        <div className="space-y-4">
                            {Object.values(groupedByEmployee).map((emp) => (
                                <div
                                    key={emp.employee_id}
                                    className="p-4 bg-card border-2 border-border/50 rounded-xl hover:border-indigo-500/30 hover:shadow-md transition-all duration-200"
                                >
                                    {/* Employee Info */}
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className={cn(
                                            "h-11 w-11 rounded-xl flex items-center justify-center text-white font-semibold text-sm shadow-sm",
                                            getColorFromString(emp.name)
                                        )}>
                                            {getInitials(emp.name)}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-foreground">{emp.name}</p>
                                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                                                <Mail className="h-3 w-3" />
                                                {emp.email}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Reporting Relationships */}
                                    <div className="ml-4 pl-4 border-l-2 border-border/50 space-y-2">
                                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                                            Reports to
                                        </p>
                                        {emp.managers.map((mgr) => (
                                            <div
                                                key={mgr.structure_id}
                                                className={cn(
                                                    "group flex items-center justify-between p-3 rounded-xl transition-colors",
                                                    mgr.used_for_attendance
                                                        ? "bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-2 border-blue-500/30"
                                                        : "bg-muted/50 border-2 border-border/50"
                                                )}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                                    <div className={cn(
                                                        "h-9 w-9 rounded-lg flex items-center justify-center text-white font-semibold text-xs",
                                                        getColorFromString(mgr.manager_name)
                                                    )}>
                                                        {getInitials(mgr.manager_name)}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <p className="font-medium text-foreground">
                                                                {mgr.manager_name}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className={cn(
                                                                    "text-xs",
                                                                    mgr.used_for_attendance
                                                                        ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                                                        : "bg-muted/50 text-muted-foreground border-border/50"
                                                                )}
                                                            >
                                                                {mgr.relationship_type}
                                                            </Badge>
                                                            {mgr.used_for_attendance && (
                                                                <Badge className="bg-blue-600 text-white text-xs">
                                                                    <Clock className="h-3 w-3 mr-1" />
                                                                    Attendance
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            {mgr.manager_email}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeleteDialog({
                                                            open: true,
                                                            structure: {
                                                                structure_id: mgr.structure_id,
                                                                employeeName: emp.name,
                                                                managerName: mgr.manager_name,
                                                            },
                                                        })
                                                    }
                                                    className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400 hover:bg-red-500/20"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Network className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm
                                    ? 'No structures match your search'
                                    : 'No reporting structures yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Define who reports to whom in your organization'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={() => setOpen(true)} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add First Relationship
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Create Relationship Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                                <Network className="h-5 w-5 text-indigo-400" />
                            </div>
                            <DialogTitle className="text-foreground">Create Reporting Relationship</DialogTitle>
                        </div>
                        <DialogDescription>
                            Define who reports to whom in your organization.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="employee">Employee (Who Reports)</Label>
                            <Select
                                value={selectedEmployeeId}
                                onValueChange={setSelectedEmployeeId}
                            >
                                <SelectTrigger className="bg-muted/50 focus:bg-background">
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees
                                        ?.filter((emp) => emp.employee_id.toString() !== selectedManagerId)
                                        .map((emp) => (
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
                        <div className="flex justify-center">
                            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">reports to</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="manager">Manager (Reports To)</Label>
                            <Select
                                value={selectedManagerId}
                                onValueChange={setSelectedManagerId}
                            >
                                <SelectTrigger className="bg-muted/50 focus:bg-background">
                                    <SelectValue placeholder="Select a manager" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees
                                        ?.filter((emp) => emp.employee_id.toString() !== selectedEmployeeId)
                                        .map((emp) => (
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
                            <Label htmlFor="relationship_type">Relationship Type</Label>
                            <Select
                                value={selectedRelationshipTypeId}
                                onValueChange={setSelectedRelationshipTypeId}
                            >
                                <SelectTrigger className="bg-muted/50 focus:bg-background">
                                    <SelectValue placeholder="Select relationship type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {relationshipTypes?.map((type) => (
                                        <SelectItem
                                            key={type.relationship_type_id}
                                            value={type.relationship_type_id.toString()}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span>{type.type_name}</span>
                                                {type.used_for_attendance && (
                                                    <Badge className="bg-blue-600 text-xs">Attendance</Badge>
                                                )}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setOpen(false)} className="rounded-lg">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={
                                !selectedEmployeeId ||
                                !selectedManagerId ||
                                !selectedRelationshipTypeId ||
                                createStructure.isPending
                            }
                            className="bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                        >
                            {createStructure.isPending ? 'Creating...' : 'Create Relationship'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog >

            {/* Delete Confirmation */}
            < AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })
                }
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Delete Reporting Relationship</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to remove the relationship where{' '}
                            <strong className="text-foreground">{deleteDialog.structure?.employeeName}</strong>{' '}
                            reports to{' '}
                            <strong className="text-foreground">{deleteDialog.structure?.managerName}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700 rounded-lg"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog >
        </>
    )
}
