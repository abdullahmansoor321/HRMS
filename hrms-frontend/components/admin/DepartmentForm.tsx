'use client'

import { useState, useEffect } from 'react'
import { useDepartments } from '@/hooks/useDepartments'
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
import { DepartmentWithStats } from '@/hooks/useDepartments'

interface DepartmentFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    department?: DepartmentWithStats | null
}

export function DepartmentForm({ open, onOpenChange, department }: DepartmentFormProps) {
    const { createDepartment, updateDepartment } = useDepartments()
    const { policies } = usePolicies()

    const [formData, setFormData] = useState({
        department_name: '',
        default_policy_id: '',
    })

    useEffect(() => {
        if (department) {
            setFormData({
                department_name: department.department_name,
                default_policy_id: department.default_policy_id?.toString() || '',
            })
        } else {
            setFormData({
                department_name: '',
                default_policy_id: '',
            })
        }
    }, [department, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            department_name: formData.department_name,
            default_policy_id: formData.default_policy_id ? parseInt(formData.default_policy_id) : null,
        }

        if (department) {
            await updateDepartment.mutateAsync({
                department_id: department.department_id,
                ...payload,
            })
        } else {
            await createDepartment.mutateAsync(payload)
        }

        onOpenChange(false)
    }

    const isLoading = createDepartment.isPending || updateDepartment.isPending

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{department ? 'Edit Department' : 'Add New Department'}</DialogTitle>
                    <DialogDescription>
                        {department
                            ? 'Update department information and default attendance policy.'
                            : 'Create a new department. You can assign a default attendance policy.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="department_name">Department Name *</Label>
                        <Input
                            id="department_name"
                            value={formData.department_name}
                            onChange={(e) => setFormData({ ...formData, department_name: e.target.value })}
                            placeholder="e.g., Engineering, Sales, HR"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="default_policy">Default Attendance Policy</Label>
                        <Select
                            value={formData.default_policy_id}
                            onValueChange={(value) => setFormData({ ...formData, default_policy_id: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select default policy (optional)" />
                            </SelectTrigger>
                            <SelectContent>
                                {policies?.map((policy) => (
                                    <SelectItem key={policy.policy_id} value={policy.policy_id.toString()}>
                                        {policy.policy_name}
                                        {policy.is_global_default && ' (Global Default)'}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500">
                            Employees in this department will inherit this policy unless they have individual overrides.
                            {formData.default_policy_id && (
                                <Button
                                    type="button"
                                    variant="link"
                                    size="sm"
                                    className="h-auto p-0 ml-2 text-xs"
                                    onClick={() => setFormData({ ...formData, default_policy_id: '' })}
                                >
                                    Clear selection
                                </Button>
                            )}
                        </p>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : department ? 'Update Department' : 'Create Department'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
