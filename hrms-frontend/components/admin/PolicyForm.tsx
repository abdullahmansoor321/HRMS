'use client'

import { useState, useEffect } from 'react'
import { usePolicyManagement } from '@/hooks/usePolicyManagement'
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
import { PolicyDetails } from '@/hooks/usePolicyManagement'

interface PolicyFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    policy?: PolicyDetails | null
}

export function PolicyForm({ open, onOpenChange, policy }: PolicyFormProps) {
    const { createPolicy, updatePolicy } = usePolicyManagement()

    const [formData, setFormData] = useState({
        policy_name: '',
        base_required_hours: '8',
        core_hours_start: '',
        core_hours_end: '',
        is_global_default: false,
    })

    useEffect(() => {
        if (policy) {
            setFormData({
                policy_name: policy.policy_name,
                base_required_hours: policy.base_required_hours.toString(),
                core_hours_start: policy.core_hours_start || '',
                core_hours_end: policy.core_hours_end || '',
                is_global_default: policy.is_global_default,
            })
        } else {
            setFormData({
                policy_name: '',
                base_required_hours: '8',
                core_hours_start: '',
                core_hours_end: '',
                is_global_default: false,
            })
        }
    }, [policy, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            policy_name: formData.policy_name,
            base_required_hours: parseFloat(formData.base_required_hours),
            core_hours_start: formData.core_hours_start || null,
            core_hours_end: formData.core_hours_end || null,
        }

        if (policy) {
            await updatePolicy.mutateAsync({
                policy_id: policy.policy_id,
                ...payload,
                is_global_default: formData.is_global_default,
            })
        } else {
            await createPolicy.mutateAsync(payload)
        }

        onOpenChange(false)
    }

    const isLoading = createPolicy.isPending || updatePolicy.isPending

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{policy ? 'Edit Policy' : 'Create New Policy'}</DialogTitle>
                    <DialogDescription>
                        {policy
                            ? 'Update attendance policy settings.'
                            : 'Create a new attendance policy to define working hour requirements.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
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
                            <Input
                                id="core_start"
                                type="time"
                                value={formData.core_hours_start}
                                onChange={(e) => setFormData({ ...formData, core_hours_start: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="core_end">Core Hours End (Optional)</Label>
                            <Input
                                id="core_end"
                                type="time"
                                value={formData.core_hours_end}
                                onChange={(e) => setFormData({ ...formData, core_hours_end: e.target.value })}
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

                    <DialogFooter>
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
