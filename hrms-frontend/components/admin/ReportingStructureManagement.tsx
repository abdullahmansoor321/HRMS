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
import { Network, Trash2, Search, ArrowRight, Clock, Users } from 'lucide-react'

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

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Reporting Structure</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Reporting Structure</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">Failed to load reporting structures.</p>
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
                            <CardTitle>Reporting Structure</CardTitle>
                            <CardDescription>
                                Define who reports to whom and for what purpose ({structures?.length || 0} relationships)
                            </CardDescription>
                        </div>
                        <Button onClick={() => setOpen(true)}>
                            <Network className="mr-2 h-4 w-4" />
                            Add Relationship
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Search */}
                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                            placeholder="Search by employee, manager, or relationship type..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    {groupedByEmployee && Object.keys(groupedByEmployee).length > 0 ? (
                        <div className="space-y-4">
                            {Object.values(groupedByEmployee).map((emp) => (
                                <div
                                    key={emp.employee_id}
                                    className="p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                                >
                                    <div className="flex items-center gap-2 mb-3">
                                        <Users className="h-5 w-5 text-indigo-600" />
                                        <div>
                                            <p className="font-medium text-gray-900">{emp.name}</p>
                                            <p className="text-sm text-gray-600">{emp.email}</p>
                                        </div>
                                    </div>

                                    <div className="ml-7 space-y-2">
                                        {emp.managers.map((mgr) => (
                                            <div
                                                key={mgr.structure_id}
                                                className={`flex items-center justify-between p-3 rounded-lg ${
                                                    mgr.used_for_attendance
                                                        ? 'bg-blue-50 border border-blue-200'
                                                        : 'bg-gray-50 border border-gray-200'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <ArrowRight className="h-4 w-4 text-gray-400" />
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-medium text-gray-900">
                                                                {mgr.manager_name}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className={
                                                                    mgr.used_for_attendance
                                                                        ? 'bg-blue-100 text-blue-700 border-blue-300'
                                                                        : 'bg-gray-100 text-gray-700 border-gray-300'
                                                                }
                                                            >
                                                                {mgr.relationship_type}
                                                            </Badge>
                                                            {mgr.used_for_attendance && (
                                                                <Badge className="bg-blue-600">
                                                                    <Clock className="h-3 w-3 mr-1" />
                                                                    Attendance
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-gray-600">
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
                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
                            <Network className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">
                                {searchTerm
                                    ? 'No structures match your search.'
                                    : 'No reporting structures yet. Define who reports to whom.'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={() => setOpen(true)} className="mt-4">
                                    <Network className="mr-2 h-4 w-4" />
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
                        <DialogTitle>Create Reporting Relationship</DialogTitle>
                        <DialogDescription>
                            Define a reporting relationship between two employees.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="employee">Employee (Who Reports)</Label>
                            <Select
                                value={selectedEmployeeId}
                                onValueChange={setSelectedEmployeeId}
                            >
                                <SelectTrigger>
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
                                                {emp.name} ({emp.email})
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="manager">Manager (Reports To)</Label>
                            <Select
                                value={selectedManagerId}
                                onValueChange={setSelectedManagerId}
                            >
                                <SelectTrigger>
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
                                                {emp.name} ({emp.email})
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="relationship_type">Relationship Type</Label>
                            <Select
                                value={selectedRelationshipTypeId}
                                onValueChange={setSelectedRelationshipTypeId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select relationship type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {relationshipTypes?.map((type) => (
                                        <SelectItem
                                            key={type.relationship_type_id}
                                            value={type.relationship_type_id.toString()}
                                        >
                                            <div className="flex items-center gap-2">
                                                {type.type_name}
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
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>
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
                        >
                            {createStructure.isPending ? 'Creating...' : 'Create Relationship'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Reporting Relationship</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to remove the reporting relationship where{' '}
                            <strong>{deleteDialog.structure?.employeeName}</strong> reports to{' '}
                            <strong>{deleteDialog.structure?.managerName}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
