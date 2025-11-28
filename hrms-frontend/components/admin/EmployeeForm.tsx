'use client'

import { useState, useEffect } from 'react'
import { useEmployees } from '@/hooks/useEmployees'
import { useJobTitles } from '@/hooks/useJobTitles'
import { useDepartmentsData } from '@/hooks/useDepartmentsData'
import { usePolicies } from '@/hooks/usePolicies'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { EmployeeWithRelations } from '@/hooks/useEmployees'
import { Checkbox } from '@/components/ui/checkbox'

interface EmployeeFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    employee?: EmployeeWithRelations | null
}

export function EmployeeForm({ open, onOpenChange, employee }: EmployeeFormProps) {
    const { createEmployee, updateEmployee } = useEmployees()
    const { jobTitles } = useJobTitles()
    const { departments } = useDepartmentsData()
    const { policies } = usePolicies()

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        job_title_id: '',
        department_id: '',
        joined_at: '',
        contact_no: '',
        policy_override_id: '',
        is_active: true,
    })

    useEffect(() => {
        if (employee) {
            setFormData({
                name: employee.name,
                email: employee.email,
                job_title_id: employee.job_title_id?.toString() || '',
                department_id: employee.department_id?.toString() || '',
                joined_at: employee.joined_at || '',
                contact_no: (employee as any).contact_no || '',
                policy_override_id: employee.policy_override_id?.toString() || '',
                is_active: employee.is_active,
            })
        } else {
            setFormData({
                name: '',
                email: '',
                job_title_id: '',
                department_id: '',
                joined_at: new Date().toISOString().split('T')[0],
                contact_no: '',
                policy_override_id: '',
                is_active: true,
            })
        }
    }, [employee, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            name: formData.name,
            email: formData.email,
            job_title_id: formData.job_title_id ? parseInt(formData.job_title_id) : null,
            department_id: formData.department_id ? parseInt(formData.department_id) : null,
            joined_at: formData.joined_at || undefined,
            contact_no: formData.contact_no || null,
            policy_override_id: formData.policy_override_id ? parseInt(formData.policy_override_id) : null,
            is_active: formData.is_active,
        }

        if (employee) {
            await updateEmployee.mutateAsync({
                employee_id: employee.employee_id,
                ...payload,
            })
        } else {
            await createEmployee.mutateAsync(payload)
        }

        onOpenChange(false)
    }

    const isLoading = createEmployee.isPending || updateEmployee.isPending

    // Filter active policies for dropdown
    const activePolicies = policies?.filter((p) => p.is_active) || []

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{employee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
                    <DialogDescription>
                        {employee
                            ? 'Update employee information. Changes will be reflected immediately.'
                            : 'Add a new employee to the system. They will be able to log in and use the attendance module.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Basic Information */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-gray-700 border-b pb-2">
                            Basic Information
                        </h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Full Name *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Enter full name"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="contact_no">Contact Number</Label>
                                <Input
                                    id="contact_no"
                                    value={formData.contact_no}
                                    onChange={(e) => setFormData({ ...formData, contact_no: e.target.value })}
                                    placeholder="e.g., 0345-1234567"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email Address *</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="employee@arytech.com"
                                required
                            />
                            <p className="text-xs text-gray-500">
                                This email will be used for login authentication.
                            </p>
                        </div>
                    </div>

                    {/* Organization Details */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-gray-700 border-b pb-2">
                            Organization Details
                        </h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="job_title">Job Title</Label>
                                <Select
                                    value={formData.job_title_id}
                                    onValueChange={(value) => setFormData({ ...formData, job_title_id: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select job title" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {jobTitles?.map((title) => (
                                            <SelectItem key={title.job_title_id} value={title.job_title_id.toString()}>
                                                {title.title_name} ({title.title_code})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="department">Department</Label>
                                <Select
                                    value={formData.department_id}
                                    onValueChange={(value) => setFormData({ ...formData, department_id: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select department" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {departments?.map((dept) => (
                                            <SelectItem key={dept.department_id} value={dept.department_id.toString()}>
                                                {dept.department_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="joined_at">Joining Date</Label>
                            <Input
                                id="joined_at"
                                type="date"
                                value={formData.joined_at}
                                onChange={(e) => setFormData({ ...formData, joined_at: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Attendance Policy */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-gray-700 border-b pb-2">
                            Attendance Settings
                        </h3>

                        <div className="space-y-2">
                            <Label htmlFor="policy_override">Policy Override</Label>
                            <Select
                                value={formData.policy_override_id}
                                onValueChange={(value) => setFormData({ ...formData, policy_override_id: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Use department default policy" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">Use Department Default</SelectItem>
                                    {activePolicies.map((policy) => (
                                        <SelectItem key={policy.policy_id} value={policy.policy_id.toString()}>
                                            {policy.policy_name} ({policy.base_required_hours}h/day)
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500">
                                Override the department's default attendance policy for this employee.
                            </p>
                        </div>

                        {employee && (
                            <div className="flex items-center space-x-2 pt-2">
                                <Checkbox
                                    id="is_active"
                                    checked={formData.is_active}
                                    onCheckedChange={(checked) =>
                                        setFormData({ ...formData, is_active: checked as boolean })
                                    }
                                />
                                <Label htmlFor="is_active" className="text-sm font-normal">
                                    Active Employee
                                </Label>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : employee ? 'Update Employee' : 'Add Employee'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
