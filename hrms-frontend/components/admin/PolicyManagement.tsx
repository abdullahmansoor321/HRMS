'use client'

import { useState } from 'react'
import { usePolicyManagement, PolicyDetails } from '@/hooks/usePolicyManagement'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { PolicyForm } from './PolicyForm'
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
import { FileText, Plus, Edit, Clock, Star } from 'lucide-react'

export function PolicyManagement() {
    const { policies, isLoading, error, deactivatePolicy } = usePolicyManagement()
    const [formOpen, setFormOpen] = useState(false)
    const [editingPolicy, setEditingPolicy] = useState<PolicyDetails | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{
        open: boolean
        policy: PolicyDetails | null
    }>({ open: false, policy: null })

    const handleEdit = (policy: PolicyDetails) => {
        setEditingPolicy(policy)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingPolicy(null)
        setFormOpen(true)
    }

    const handleDeactivate = async () => {
        if (deactivateDialog.policy) {
            await deactivatePolicy.mutateAsync(deactivateDialog.policy.policy_id)
            setDeactivateDialog({ open: false, policy: null })
        }
    }

    const formatTime = (time: string | null) => {
        if (!time) return 'Not set'
        return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        })
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Policy Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">
                            Failed to load policies. Please check your permissions and try again.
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
                    <CardTitle>Policy Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const activePolicies = policies?.filter((p) => p.is_active) || []
    const inactivePolicies = policies?.filter((p) => !p.is_active) || []

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Policy Management</CardTitle>
                            <CardDescription>
                                Manage attendance policies and working hour requirements ({activePolicies.length} active)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Policy
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {activePolicies.length > 0 ? (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-2">
                                {activePolicies.map((policy) => (
                                    <Card key={policy.policy_id} className="hover:shadow-md transition-shadow">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="h-5 w-5 text-indigo-600" />
                                                    <div>
                                                        <CardTitle className="text-lg flex items-center gap-2">
                                                            {policy.policy_name}
                                                            {policy.is_global_default && (
                                                                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                                            )}
                                                        </CardTitle>
                                                        {policy.is_global_default && (
                                                            <Badge variant="secondary" className="mt-1 text-xs">
                                                                Global Default
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="space-y-2 text-sm">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-gray-600">Required Hours/Day:</span>
                                                    <Badge variant="outline" className="font-mono">
                                                        {policy.base_required_hours}h
                                                    </Badge>
                                                </div>

                                                <div className="flex items-center justify-between">
                                                    <span className="text-gray-600">Core Hours:</span>
                                                    <div className="flex items-center gap-1 text-xs">
                                                        <Clock className="h-3 w-3" />
                                                        {policy.core_hours_start && policy.core_hours_end
                                                            ? `${formatTime(policy.core_hours_start)} - ${formatTime(
                                                                policy.core_hours_end
                                                            )}`
                                                            : 'Not set'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 pt-2 border-t">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleEdit(policy)}
                                                    className="flex-1"
                                                >
                                                    <Edit className="mr-1 h-3 w-3" />
                                                    Edit
                                                </Button>
                                                {!policy.is_global_default && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setDeactivateDialog({ open: true, policy })}
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    >
                                                        Deactivate
                                                    </Button>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {inactivePolicies.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-medium text-gray-500 mb-3">Inactive Policies</h3>
                                    <div className="space-y-2">
                                        {inactivePolicies.map((policy) => (
                                            <div
                                                key={policy.policy_id}
                                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                            >
                                                <div>
                                                    <p className="font-medium text-gray-900">{policy.policy_name}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {policy.base_required_hours}h/day
                                                    </p>
                                                </div>
                                                <Badge variant="secondary">Inactive</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">No policies yet. Create your first attendance policy!</p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Policy
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <PolicyForm open={formOpen} onOpenChange={setFormOpen} policy={editingPolicy} />

            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Policy</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate <strong>{deactivateDialog.policy?.policy_name}</strong>?
                            This policy will no longer be available for assignment to new employees or departments.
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
