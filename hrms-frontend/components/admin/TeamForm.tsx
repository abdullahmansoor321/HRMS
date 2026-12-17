'use client'

import { useState, useEffect, useMemo } from 'react'
import { useTeams } from '@/hooks/useTeams'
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
import { TeamWithStats } from '@/hooks/useTeams'

interface TeamFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    team?: TeamWithStats | null
}

export function TeamForm({ open, onOpenChange, team }: TeamFormProps) {
    const { createTeam, updateTeam } = useTeams()
    const { policies } = usePolicies()

    const initialFormData = useMemo(() => {
        if (team) {
            return {
                team_name: team.team_name,
                default_policy_id: team.default_policy_id?.toString() || '',
            }
        }
        return {
            team_name: '',
            default_policy_id: '',
        }
    }, [team])

    const [formData, setFormData] = useState(initialFormData)

    // Reset form when dialog opens/closes or team changes
    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            team_name: formData.team_name,
            default_policy_id: formData.default_policy_id ? parseInt(formData.default_policy_id) : null,
        }

        if (team) {
            await updateTeam.mutateAsync({
                team_id: team.team_id,
                ...payload,
            })
        } else {
            await createTeam.mutateAsync(payload)
        }

        onOpenChange(false)
    }

    const isLoading = createTeam.isPending || updateTeam.isPending

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{team ? 'Edit Team' : 'Add New Team'}</DialogTitle>
                    <DialogDescription>
                        {team
                            ? 'Update team information and default attendance policy.'
                            : 'Create a new team. You can assign a default attendance policy.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="team_name">Team Name *</Label>
                        <Input
                            id="team_name"
                            value={formData.team_name}
                            onChange={(e) => setFormData({ ...formData, team_name: e.target.value })}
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
                        <p className="text-xs text-muted-foreground">
                            Employees in this team will inherit this policy unless they have individual overrides.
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
                            {isLoading ? 'Saving...' : team ? 'Update Team' : 'Create Team'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
