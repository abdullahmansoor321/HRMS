'use client'

import { useState, useEffect, useMemo } from 'react'
import { usePolicyManagement } from '@/hooks/usePolicyManagement'
import { useEmployees } from '@/hooks/useEmployees'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { toast } from 'sonner'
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
import { Checkbox } from '@/components/ui/checkbox'
import { TimePicker } from '@/components/ui/time-picker'
import { DatePicker } from '@/components/ui/date-picker'
import { EmployeeMultiSelect } from '@/components/ui/employee-multi-select'
import { PolicyDetails } from '@/hooks/usePolicyManagement'
import { Separator } from '@/components/ui/separator'
import { Users, Calendar } from 'lucide-react'

interface PolicyFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    policy?: PolicyDetails | null
}

export function PolicyForm({ open, onOpenChange, policy }: PolicyFormProps) {
    const { createPolicy, updatePolicy } = usePolicyManagement()
    const { employees, refetch: refetchEmployees } = useEmployees()
    const supabase = createClient()

    // Get employees currently assigned to this policy
    const [currentlyAssignedIds, setCurrentlyAssignedIds] = useState<number[]>([])
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])
    const [effectiveFrom, setEffectiveFrom] = useState<Date>(new Date())
    const [isAssigning, setIsAssigning] = useState(false)

    // Fetch currently assigned employees when policy changes
    useEffect(() => {
        if (policy && employees) {
            const assignedIds = employees
                .filter((emp) => emp.policy_override_id === policy.policy_id)
                .map((emp) => emp.employee_id)
            setCurrentlyAssignedIds(assignedIds)
            setSelectedEmployeeIds(assignedIds)
        } else {
            setCurrentlyAssignedIds([])
            setSelectedEmployeeIds([])
        }
    }, [policy, employees])

    const initialFormData = useMemo(() => {
        if (policy) {
            return {
                policy_name: policy.policy_name,
                base_required_hours: policy.base_required_hours.toString(),
                core_hours_start: policy.core_hours_start || '',
                core_hours_end: policy.core_hours_end || '',
                is_global_default: policy.is_global_default,
            }
        }
        return {
            policy_name: '',
            base_required_hours: '8',
            core_hours_start: '',
            core_hours_end: '',
            is_global_default: false,
        }
    }, [policy])

    const [formData, setFormData] = useState(initialFormData)

    // Reset form when dialog opens/closes or policy changes
    useEffect(() => {
        setFormData(initialFormData)
        setEffectiveFrom(new Date())
    }, [initialFormData, open])

    // Get list of employees for multi-select
    const employeeOptions = useMemo(() => {
        return (employees || [])
            .filter((emp) => emp.is_active)
            .map((emp) => ({
                employee_id: emp.employee_id,
                name: emp.name,
                email: emp.email,
            }))
    }, [employees])

    // Check if employee assignments changed
    const assignmentsChanged = useMemo(() => {
        if (!policy) return selectedEmployeeIds.length > 0
        const currentSet = new Set(currentlyAssignedIds)
        const selectedSet = new Set(selectedEmployeeIds)
        if (currentSet.size !== selectedSet.size) return true
        for (const id of currentSet) {
            if (!selectedSet.has(id)) return true
        }
        return false
    }, [currentlyAssignedIds, selectedEmployeeIds, policy])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsAssigning(true)

        try {
            const payload = {
                policy_name: formData.policy_name,
                base_required_hours: parseFloat(formData.base_required_hours),
                core_hours_start: formData.core_hours_start || null,
                core_hours_end: formData.core_hours_end || null,
            }

            let policyId = policy?.policy_id

            if (policy) {
                // Update existing policy
                await updatePolicy.mutateAsync({
                    policy_id: policy.policy_id,
                    ...payload,
                    is_global_default: formData.is_global_default,
                })
            } else {
                // Create new policy
                const result = await createPolicy.mutateAsync(payload)
                policyId = result.policy_id
            }

            // Handle employee assignments if changed
            if (assignmentsChanged && policyId) {
                const effectiveDateStr = format(effectiveFrom, 'yyyy-MM-dd')
                
                // Find employees to add (newly selected)
                const toAdd = selectedEmployeeIds.filter((id) => !currentlyAssignedIds.includes(id))
                
                // Find employees to remove (previously assigned but now unselected)
                const toRemove = currentlyAssignedIds.filter((id) => !selectedEmployeeIds.includes(id))

                try {
                    // Add policy to new employees
                    for (const empId of toAdd) {
                        // Update employee's policy_override_id
                        const updateResult = await supabase
                            .from('Employees')
                            .update({ policy_override_id: policyId })
                            .eq('employee_id', empId)

                        if (updateResult.error) {
                            throw new Error(
                                `Failed to assign policy to employee ${empId}: ${updateResult.error.message}`
                            )
                        }

                        // Record in policy history
                        const historyResult = await supabase
                            .from('EmployeePolicyHistory')
                            .insert({
                                employee_id: empId,
                                policy_id: policyId,
                                effective_from: effectiveDateStr,
                                change_reason: `Assigned via policy management: ${formData.policy_name}`,
                            })

                        if (historyResult.error) {
                            throw new Error(
                                `Failed to record policy history for employee ${empId}: ${historyResult.error.message}`
                            )
                        }
                    }

                    // Remove policy from unselected employees (set to null/team default)
                    for (const empId of toRemove) {
                        const removeResult = await supabase
                            .from('Employees')
                            .update({ policy_override_id: null })
                            .eq('employee_id', empId)

                        if (removeResult.error) {
                            throw new Error(
                                `Failed to remove policy from employee ${empId}: ${removeResult.error.message}`
                            )
                        }
                    }

                    if (toAdd.length > 0 || toRemove.length > 0) {
                        toast.success(
                            `Policy assignments updated: ${toAdd.length} added, ${toRemove.length} removed`,
                            { description: `Effective from ${effectiveDateStr}` }
                        )
                        // Refresh employees list to show updated assignments
                        refetchEmployees()
                    }
                } catch (assignmentError) {
                    const errorMessage =
                        assignmentError instanceof Error
                            ? assignmentError.message
                            : 'Unknown error occurred while updating employee assignments'
                    console.error('Employee assignment error:', assignmentError)
                    throw new Error(`Failed to update employee assignments: ${errorMessage}`)
                }
            }

            onOpenChange(false)
        } catch (error: unknown) {
            // Enhanced error logging for debugging
            console.error('Error saving policy (full):', error)
            console.error('Error type:', typeof error)
            console.error('Error JSON:', JSON.stringify(error, null, 2))
            
            let errorMessage = 'An unexpected error occurred'
            if (error instanceof Error) {
                errorMessage = error.message
            } else if (error && typeof error === 'object' && 'message' in error) {
                errorMessage = String((error as { message: unknown }).message)
            } else if (error && typeof error === 'object' && 'code' in error) {
                // RLS policy violations often come with a code
                const code = (error as { code?: string }).code
                if (code === '42501') {
                    errorMessage = 'Permission denied. Only admins can create/modify policies.'
                } else {
                    errorMessage = `Database error (code: ${code})`
                }
            }
            
            toast.error('Failed to save policy', { description: errorMessage })
        } finally {
            setIsAssigning(false)
        }
    }

    const isLoading = createPolicy.isPending || updatePolicy.isPending || isAssigning

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{policy ? 'Edit Policy' : 'Create New Policy'}</DialogTitle>
                    <DialogDescription>
                        {policy
                            ? 'Update attendance policy settings and manage employee assignments.'
                            : 'Create a new attendance policy and assign employees.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Policy Details Section */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="policy_name">Policy Name *</Label>
                            <Input
                                id="policy_name"
                                value={formData.policy_name}
                                onChange={(e) => setFormData({ ...formData, policy_name: e.target.value })}
                                placeholder="e.g., Standard 8 Hours, Flexible Hours"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="base_hours">Base Required Hours Per Day *</Label>
                            <Input
                                id="base_hours"
                                type="number"
                                step="0.5"
                                min="0"
                                max="24"
                                value={formData.base_required_hours}
                                onChange={(e) => setFormData({ ...formData, base_required_hours: e.target.value })}
                                required
                            />
                            <p className="text-xs text-gray-500">
                                Minimum hours employees must work per day
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="core_start">Core Hours Start (Optional)</Label>
                                <TimePicker
                                    value={formData.core_hours_start}
                                    onChange={(time) => setFormData({ ...formData, core_hours_start: time })}
                                    placeholder="Select start time"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="core_end">Core Hours End (Optional)</Label>
                                <TimePicker
                                    value={formData.core_hours_end}
                                    onChange={(time) => setFormData({ ...formData, core_hours_end: time })}
                                    placeholder="Select end time"
                                />
                            </div>
                        </div>

                        <p className="text-xs text-gray-500">
                            Core hours are the time window when employees must be present
                        </p>

                        {policy && (
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="global_default"
                                    checked={formData.is_global_default}
                                    onCheckedChange={(checked) =>
                                        setFormData({ ...formData, is_global_default: checked as boolean })
                                    }
                                />
                                <Label htmlFor="global_default" className="text-sm font-normal cursor-pointer">
                                    Set as global default policy
                                </Label>
                            </div>
                        )}
                    </div>

                    <Separator />

                    {/* Employee Assignment Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <Label className="text-sm font-medium">Assign Employees</Label>
                        </div>

                        <div className="space-y-2">
                            <EmployeeMultiSelect
                                employees={employeeOptions}
                                selectedIds={selectedEmployeeIds}
                                onChange={setSelectedEmployeeIds}
                                placeholder="Search and select employees..."
                            />
                            <p className="text-xs text-gray-500">
                                {selectedEmployeeIds.length} employee(s) selected
                                {policy && currentlyAssignedIds.length > 0 && (
                                    <span> • Currently {currentlyAssignedIds.length} assigned</span>
                                )}
                            </p>
                        </div>

                        {/* Show effective date only if assignments changed */}
                        {assignmentsChanged && (
                            <div className="space-y-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-blue-600" />
                                    <Label className="text-sm font-medium text-blue-800">
                                        Effective From Date *
                                    </Label>
                                </div>
                                <DatePicker
                                    value={effectiveFrom}
                                    onChange={(date) => date && setEffectiveFrom(date)}
                                    placeholder="Select effective date"
                                />
                                <p className="text-xs text-blue-600">
                                    Policy assignments will be recorded in history from this date.
                                    Past attendance calculations will not be affected.
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : policy ? 'Update Policy' : 'Create Policy'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
