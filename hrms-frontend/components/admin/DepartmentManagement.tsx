'use client'

import { useState } from 'react'
import { useDepartments, DepartmentWithStats } from '@/hooks/useDepartments'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { DepartmentForm } from './DepartmentForm'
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
import { Building2, Plus, Edit, Trash2 } from 'lucide-react'

export function DepartmentManagement() {
    const { departments, isLoading, error, deleteDepartment } = useDepartments()
    const [formOpen, setFormOpen] = useState(false)
    const [editingDepartment, setEditingDepartment] = useState<DepartmentWithStats | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        department: DepartmentWithStats | null
    }>({ open: false, department: null })

    const handleEdit = (department: DepartmentWithStats) => {
        setEditingDepartment(department)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingDepartment(null)
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.department) {
            await deleteDepartment.mutateAsync(deleteDialog.department.department_id)
            setDeleteDialog({ open: false, department: null })
        }
    }

    const canDelete = (dept: DepartmentWithStats) => {
        return (dept.employee_count || 0) === 0
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Department Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">
                            Failed to load departments. Please check your permissions and try again.
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Department Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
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
                            <CardTitle>Department Management</CardTitle>
                            <CardDescription>
                                Manage organizational departments and their attendance policies ({departments?.length || 0} total)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Department
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {departments && departments.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {departments.map((department) => (
                                <Card key={department.department_id} className="hover:shadow-md transition-shadow">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-5 w-5 text-blue-600" />
                                                <CardTitle className="text-lg">{department.department_name}</CardTitle>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-600">Employees:</span>
                                            <Badge variant="outline">{department.employee_count || 0}</Badge>
                                        </div>

                                        {department.AttendancePolicies && (
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-gray-600">Default Policy:</span>
                                                <Badge variant="secondary" className="text-xs">
                                                    {department.AttendancePolicies.policy_name}
                                                </Badge>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 pt-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleEdit(department)}
                                                className="flex-1"
                                            >
                                                <Edit className="mr-1 h-3 w-3" />
                                                Edit
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={!canDelete(department)}
                                                onClick={() => setDeleteDialog({ open: true, department })}
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>

                                        {!canDelete(department) && (
                                            <p className="text-xs text-amber-600">
                                                Cannot delete: Has active employees
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">No departments yet. Create your first department!</p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Department
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <DepartmentForm open={formOpen} onOpenChange={setFormOpen} department={editingDepartment} />

            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Department</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{deleteDialog.department?.department_name}</strong>?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
