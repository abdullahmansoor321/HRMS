'use client'

import { useState } from 'react'
import { useEmployees, EmployeeWithRelations } from '@/hooks/useEmployees'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmployeeForm } from './EmployeeForm'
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
import { Search, UserPlus, Edit, UserX } from 'lucide-react'

export function EmployeeList() {
    const { employees, isLoading, error, deactivateEmployee } = useEmployees()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingEmployee, setEditingEmployee] = useState<EmployeeWithRelations | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{
        open: boolean
        employee: EmployeeWithRelations | null
    }>({ open: false, employee: null })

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

    const filteredEmployees = employees?.filter(
        (emp) =>
            emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.Departments?.department_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.JobTitles?.title_name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Employee Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">
                            Failed to load employees. Please check your permissions and try again.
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
                    <CardTitle>Employee Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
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
                            <CardTitle>Employee Management</CardTitle>
                            <CardDescription>
                                Manage all employees in the organization ({employees?.length || 0} total)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Add Employee
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {/* Search Bar */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <Input
                                placeholder="Search employees by name, email, department, or job title..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        {/* Employee Table */}
                        {filteredEmployees && filteredEmployees.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="text-left py-3 px-4 font-medium text-gray-700">Name</th>
                                            <th className="text-left py-3 px-4 font-medium text-gray-700">Email</th>
                                            <th className="text-left py-3 px-4 font-medium text-gray-700">
                                                Job Title
                                            </th>
                                            <th className="text-left py-3 px-4 font-medium text-gray-700">
                                                Department
                                            </th>
                                            <th className="text-center py-3 px-4 font-medium text-gray-700">Status</th>
                                            <th className="text-right py-3 px-4 font-medium text-gray-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredEmployees.map((employee) => (
                                            <tr
                                                key={employee.employee_id}
                                                className="border-b hover:bg-gray-50 transition-colors"
                                            >
                                                <td className="py-3 px-4">
                                                    <div className="font-medium text-gray-900">{employee.name}</div>
                                                </td>
                                                <td className="py-3 px-4 text-gray-600">{employee.email}</td>
                                                <td className="py-3 px-4">
                                                    {employee.JobTitles ? (
                                                        <Badge variant="outline">{employee.JobTitles.title_name}</Badge>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-gray-600">
                                                    {employee.Departments?.department_name || '-'}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    {employee.is_active ? (
                                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="secondary">Inactive</Badge>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleEdit(employee)}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        {employee.is_active && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setDeactivateDialog({ open: true, employee })
                                                                }
                                                            >
                                                                <UserX className="h-4 w-4 text-red-600" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-sm text-gray-500">
                                    {searchTerm ? 'No employees found matching your search.' : 'No employees yet.'}
                                </p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <EmployeeForm open={formOpen} onOpenChange={setFormOpen} employee={editingEmployee} />

            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Employee</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate{' '}
                            <strong>{deactivateDialog.employee?.name}</strong>? They will no longer be able to access
                            the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-red-600 hover:bg-red-700">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
