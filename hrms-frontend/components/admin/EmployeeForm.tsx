'use client'

import { useState, useEffect, useMemo } from 'react'
import { useEmployees } from '@/hooks/useEmployees'
import { useJobTitles } from '@/hooks/useJobTitles'
import { useTeamsData } from '@/hooks/useTeamsData'
import { usePolicies } from '@/hooks/usePolicies'
import { useReportingStructure } from '@/hooks/useReportingStructure'
import { format, parse } from 'date-fns'
import { Plus } from 'lucide-react'
import { PolicyForm } from './PolicyForm'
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
import { DatePicker } from '@/components/ui/date-picker'

interface EmployeeFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    employee?: EmployeeWithRelations | null
    mode?: 'edit' | 'view'
}

export function EmployeeForm({ open, onOpenChange, employee, mode = 'edit' }: EmployeeFormProps) {
    const { employees, createEmployee, updateEmployee } = useEmployees()
    const { jobTitles } = useJobTitles()
    const { teams } = useTeamsData()
    const { policies } = usePolicies()
    const { structures, createStructure, deleteStructure } = useReportingStructure()

    // Get current attendance approver for this employee
    const currentApprover = useMemo(() => {
        if (!employee || !structures) return null
        const approverRelation = structures.find(
            s => s.employee_id === employee.employee_id && s.RelationshipType?.used_for_attendance === true
        )
        return approverRelation ? {
            structure_id: approverRelation.structure_id,
            approver_id: approverRelation.reports_to_employee_id
        } : null
    }, [employee, structures])

    // Filter employees who can be approvers (exclude the employee being edited)
    const potentialApprovers = useMemo(() => {
        return (employees || []).filter(e =>
            e.is_active && (!employee || e.employee_id !== employee.employee_id)
        )
    }, [employees, employee])

    const initialFormData = useMemo(() => {
        if (employee) {
            return {
                name: employee.name,
                email: employee.email,
                job_title_id: employee.job_title_id?.toString() || '',
                team_id: employee.team_id?.toString() || '',
                joined_at: employee.joined_at || '',
                contact_no: 'contact_no' in employee ? (employee as EmployeeWithRelations & { contact_no?: string }).contact_no || '' : '',
                policy_override_id: employee.policy_override_id?.toString() || 'default',
                policy_effective_from: new Date().toISOString().split('T')[0], // Default to today
                is_active: employee.is_active,
                attendance_approver_id: '', // Will be set from currentApprover
            }
        }
        return {
            name: '',
            email: '',
            job_title_id: '',
            team_id: '',
            joined_at: new Date().toISOString().split('T')[0],
            contact_no: '',
            policy_override_id: 'default',
            policy_effective_from: new Date().toISOString().split('T')[0],
            is_active: true,
            attendance_approver_id: '',
        }
    }, [employee])

    const [formData, setFormData] = useState(initialFormData)
    const [showPolicyForm, setShowPolicyForm] = useState(false)

    const isView = mode === 'view'

    // Reset form when dialog opens/closes or employee changes
    useEffect(() => {
        setFormData({
            ...initialFormData,
            attendance_approver_id: currentApprover?.approver_id?.toString() || '',
        })
    }, [initialFormData, open, currentApprover])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const newPolicyId = (formData.policy_override_id && formData.policy_override_id !== 'default')
            ? parseInt(formData.policy_override_id)
            : null

        // Check if policy is being changed
        const policyChanged = employee && (
            (employee.policy_override_id?.toString() || 'default') !== formData.policy_override_id
        )

        const payload = {
            name: formData.name,
            email: formData.email,
            job_title_id: formData.job_title_id ? parseInt(formData.job_title_id) : null,
            team_id: formData.team_id ? parseInt(formData.team_id) : null,
            joined_at: formData.joined_at || undefined,
            contact_no: formData.contact_no || null,
            policy_override_id: newPolicyId,
            is_active: formData.is_active,
        }

        let createdEmployeeId: number | null = null

        if (employee) {
            await updateEmployee.mutateAsync({
                employee_id: employee.employee_id,
                ...payload,
                // Only include effective_from if policy changed and new policy is set
                ...(policyChanged && newPolicyId ? { policy_effective_from: formData.policy_effective_from } : {}),
            })
            createdEmployeeId = employee.employee_id
        } else {
            const result = await createEmployee.mutateAsync(payload)
            createdEmployeeId = result?.employee_id
        }

        // Handle attendance approver assignment
        const newApproverId = formData.attendance_approver_id ? parseInt(formData.attendance_approver_id) : null
        const currentApproverId = currentApprover?.approver_id || null

        if (createdEmployeeId && newApproverId !== currentApproverId) {
            // Remove existing attendance approver relationship if it exists
            if (currentApprover?.structure_id) {
                await deleteStructure.mutateAsync(currentApprover.structure_id)
            }

            // Create new attendance approver relationship if selected
            if (newApproverId) {
                await createStructure.mutateAsync({
                    employee_id: createdEmployeeId,
                    reports_to_employee_id: newApproverId,
                    relationship_type_id: 1, // ATTENDANCE_APPROVER type
                })
            }
        }

        onOpenChange(false)
    }

    const isLoading = createEmployee.isPending || updateEmployee.isPending ||
        createStructure.isPending || deleteStructure.isPending

    // Filter active policies for dropdown
    const activePolicies = policies?.filter((p) => p.is_active) || []

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{isView ? 'View Employee' : (employee ? 'Edit Employee' : 'Add New Employee')}</DialogTitle>
                        <DialogDescription>
                            {isView
                                ? 'Read-only view of employee information.'
                                : (employee
                                    ? 'Update employee information. Changes will be reflected immediately.'
                                    : 'Add a new employee to the system. They will be able to log in and use the attendance module.')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Basic Information */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-foreground border-b border-border/50 pb-2">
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
                                        disabled={isView}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact_no">Contact Number</Label>
                                    <Input
                                        id="contact_no"
                                        value={formData.contact_no}
                                        onChange={(e) => setFormData({ ...formData, contact_no: e.target.value })}
                                        placeholder="e.g., 0345-1234567"
                                        disabled={isView}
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
                                    disabled={isView}
                                />
                                <p className="text-xs text-muted-foreground">
                                    This email will be used for login authentication.
                                </p>
                            </div>
                        </div>

                        {/* Organization Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-foreground border-b border-border/50 pb-2">
                                Organization Details
                            </h3>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="job_title">Job Title</Label>
                                    <Select
                                        value={formData.job_title_id}
                                        onValueChange={(value) => setFormData({ ...formData, job_title_id: value })}
                                        disabled={isView}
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
                                    <Label htmlFor="team">Team</Label>
                                    <Select
                                        value={formData.team_id}
                                        onValueChange={(value) => setFormData({ ...formData, team_id: value })}
                                        disabled={isView}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select team" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {teams?.map((team) => (
                                                <SelectItem key={team.team_id} value={team.team_id.toString()}>
                                                    {team.team_name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2 min-w-0">
                                    <Label htmlFor="attendance_approver">Attendance Approver</Label>
                                    <Select
                                        value={formData.attendance_approver_id || 'none'}
                                        onValueChange={(value) => setFormData({ ...formData, attendance_approver_id: value === 'none' ? '' : value })}
                                        disabled={isView}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue className="truncate" placeholder="Select approver (optional)" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">No Approver Assigned</SelectItem>
                                            {potentialApprovers.map((emp) => (
                                                <SelectItem key={emp.employee_id} value={emp.employee_id.toString()}>
                                                    {emp.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground">
                                        Who will approve this employee&apos;s attendance requests? Can be set later from Org Structure.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="joined_at">Joining Date</Label>
                                    <DatePicker
                                        value={formData.joined_at ? parse(formData.joined_at, 'yyyy-MM-dd', new Date()) : undefined}
                                        onChange={(date: Date | undefined) => setFormData({ ...formData, joined_at: date ? format(date, 'yyyy-MM-dd') : '' })}
                                        placeholder="Select joining date"
                                        disabled={isView}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Attendance Policy */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-medium text-foreground border-b border-border/50 pb-2">
                                Attendance Settings
                            </h3>

                            <div className="space-y-2">
                                <Label htmlFor="policy_override">Policy Override</Label>
                                <div className="flex gap-2">
                                    <Select
                                        value={formData.policy_override_id || 'default'}
                                        onValueChange={(value) => setFormData({ ...formData, policy_override_id: value })}
                                        disabled={isView}
                                    >
                                        <SelectTrigger className="flex-1">
                                            <SelectValue placeholder="Use team default policy" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="default">Use Team Default</SelectItem>
                                            {activePolicies.map((policy) => (
                                                <SelectItem key={policy.policy_id} value={policy.policy_id.toString()}>
                                                    {policy.policy_name} ({policy.base_required_hours}h/day)
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => setShowPolicyForm(true)}
                                        title="Create new policy"
                                        disabled={isView}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Override the team&apos;s default attendance policy for this employee.
                                </p>
                            </div>

                            {/* Show effective date picker when editing and policy is changed */}
                            {employee && formData.policy_override_id !== 'default' &&
                                (employee.policy_override_id?.toString() || 'default') !== formData.policy_override_id && (
                                    <div className="space-y-2 p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
                                        <Label htmlFor="policy_effective_from" className="text-blue-400">
                                            Policy Effective From *
                                        </Label>
                                        <DatePicker
                                            value={formData.policy_effective_from ? parse(formData.policy_effective_from, 'yyyy-MM-dd', new Date()) : new Date()}
                                            onChange={(date: Date | undefined) => setFormData({ ...formData, policy_effective_from: date ? format(date, 'yyyy-MM-dd') : '' })}
                                            placeholder="Select effective date"
                                            disabled={isView}
                                        />
                                        <p className="text-xs text-blue-400/80">
                                            Past attendance will use the policy that was active on each date.
                                            This new policy will apply from this date forward.
                                        </p>
                                    </div>
                                )}

                            {employee && (
                                <div className="flex items-center space-x-2 pt-2">
                                    <Checkbox
                                        id="is_active"
                                        checked={formData.is_active}
                                        onCheckedChange={(checked) =>
                                            setFormData({ ...formData, is_active: checked as boolean })
                                        }
                                        disabled={isView}
                                    />
                                    <Label htmlFor="is_active" className="text-sm font-normal">
                                        Active Employee
                                    </Label>
                                </div>
                            )}
                        </div>

                        <DialogFooter className="pt-4 border-t border-border/50">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {isView ? 'Close' : 'Cancel'}
                            </Button>
                            {!isView && (
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? 'Saving...' : employee ? 'Update Employee' : 'Add Employee'}
                                </Button>
                            )}
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Nested Policy Form Dialog */}
            <PolicyForm
                open={showPolicyForm}
                onOpenChange={setShowPolicyForm}
            />
        </>
    )
}
