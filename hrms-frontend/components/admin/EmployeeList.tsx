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
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                            <CardTitle className="text-base md:text-lg">Employee Management</CardTitle>
                            <CardDescription className="text-xs md:text-sm">
                                Manage all employees in the organization ({employees?.length || 0} total)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd} className="w-full sm:w-auto text-xs md:text-sm">
                            <UserPlus className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                            <span className="hidden xs:inline">Add </span><span>Employee</span>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-3 md:p-6">
                    <div className="space-y-4">
                        {/* Search Bar */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-3 w-3 md:h-4 md:w-4 -translate-y-1/2 text-gray-400" />
                            <Input
                                placeholder="Search employees..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 md:pl-10 text-xs md:text-sm"
                            />
                        </div>

                        {/* Employee Table */}
                        {filteredEmployees && filteredEmployees.length > 0 ? (
                            <div className="overflow-x-auto rounded-lg border">
                                <table className="w-full text-xs md:text-sm">
                                    <thead>
                                        <tr className="border-b bg-gray-50">
                                            <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap">Name</th>
                                            <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap hidden sm:table-cell">Email</th>
                                            <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap">Job Title</th>
                                            <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap hidden md:table-cell">Department</th>
                                            <th className="text-center py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap hidden lg:table-cell">Status</th>
                                            <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-gray-700 whitespace-nowrap">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredEmployees.map((employee) => (
                                            <tr
                                                key={employee.employee_id}
                                                className="border-b hover:bg-gray-50 transition-colors"
                                            >
                                                <td className="py-2 md:py-3 px-2 md:px-4">
                                                    <div className="font-medium text-gray-900">{employee.name}</div>
                                                    <div className="text-[10px] text-gray-500 sm:hidden">{employee.email}</div>
                                                    <div className="text-[10px] text-gray-500 md:hidden">{employee.Departments?.department_name || '-'}</div>
                                                </td>
                                                <td className="py-2 md:py-3 px-2 md:px-4 text-gray-600 hidden sm:table-cell">{employee.email}</td>
                                                <td className="py-2 md:py-3 px-2 md:px-4">
                                                    {employee.JobTitles ? (
                                                        <Badge variant="outline" className="text-[10px] md:text-xs">{employee.JobTitles.title_name}</Badge>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                                <td className="py-2 md:py-3 px-2 md:px-4 text-gray-600 hidden md:table-cell">
                                                    {employee.Departments?.department_name || '-'}
                                                </td>
                                                <td className="py-2 md:py-3 px-2 md:px-4 text-center hidden lg:table-cell">
                                                    {employee.is_active ? (
                                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] md:text-xs">
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="secondary" className="text-[10px] md:text-xs">Inactive</Badge>
                                                    )}
                                                </td>
                                                <td className="py-2 md:py-3 px-2 md:px-4">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleEdit(employee)}
                                                            className="h-7 w-7 md:h-8 md:w-8 p-0"
                                                        >
                                                            <Edit className="h-3 w-3 md:h-4 md:w-4" />
                                                        </Button>
                                                        {employee.is_active && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setDeactivateDialog({ open: true, employee })
                                                                }
                                                                className="h-7 w-7 md:h-8 md:w-8 p-0"
                                                            >
                                                                <UserX className="h-3 w-3 md:h-4 md:w-4 text-red-600" />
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
