'use client'

import { useState, useEffect, useMemo } from 'react'
import { useJobTitleManagement, JobTitle } from '@/hooks/useJobTitleManagement'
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
import { Briefcase, Plus, Edit, Trash2 } from 'lucide-react'

export function JobTitleManagement() {
    const { jobTitles, isLoading, error, createJobTitle, updateJobTitle, deactivateJobTitle } = useJobTitleManagement()
    const [formOpen, setFormOpen] = useState(false)
    const [editingJobTitle, setEditingJobTitle] = useState<JobTitle | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{
        open: boolean
        jobTitle: JobTitle | null
    }>({ open: false, jobTitle: null })

    const initialFormData = useMemo(() => {
        if (editingJobTitle) {
            return {
                title_name: editingJobTitle.title_name,
                title_code: editingJobTitle.title_code,
                level: editingJobTitle.level?.toString() || '',
            }
        }
        return {
            title_name: '',
            title_code: '',
            level: '',
        }
    }, [editingJobTitle])

    const [formData, setFormData] = useState(initialFormData)

    // Reset form when dialog opens/closes or editing job title changes
    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, formOpen])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            title_name: formData.title_name,
            title_code: formData.title_code,
            level: formData.level ? parseInt(formData.level) : null,
        }

        if (editingJobTitle) {
            await updateJobTitle.mutateAsync({
                job_title_id: editingJobTitle.job_title_id,
                ...payload,
            })
        } else {
            await createJobTitle.mutateAsync(payload)
        }

        setFormOpen(false)
        setEditingJobTitle(null)
    }

    const handleEdit = (jobTitle: JobTitle) => {
        setEditingJobTitle(jobTitle)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingJobTitle(null)
        setFormOpen(true)
    }

    const handleDeactivate = async () => {
        if (deactivateDialog.jobTitle) {
            await deactivateJobTitle.mutateAsync(deactivateDialog.jobTitle.job_title_id)
            setDeactivateDialog({ open: false, jobTitle: null })
        }
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Job Title Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">Failed to load job titles.</p>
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
                    <CardTitle>Job Title Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const activeJobTitles = jobTitles?.filter((jt) => jt.is_active) || []
    const inactiveJobTitles = jobTitles?.filter((jt) => !jt.is_active) || []

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Job Title Management</CardTitle>
                            <CardDescription>
                                Manage job titles and organizational levels ({activeJobTitles.length} active)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Job Title
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {activeJobTitles.length > 0 ? (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-3">
                                {activeJobTitles.map((jobTitle) => (
                                    <Card key={jobTitle.job_title_id} className="hover:shadow-md transition-shadow">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Briefcase className="h-5 w-5 text-blue-600" />
                                                    <CardTitle className="text-base">{jobTitle.title_name}</CardTitle>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-gray-600">Code:</span>
                                                <Badge variant="outline" className="font-mono">
                                                    {jobTitle.title_code}
                                                </Badge>
                                            </div>
                                            {jobTitle.level !== null && (
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="text-gray-600">Level:</span>
                                                    <Badge variant="secondary">{jobTitle.level}</Badge>
                                                </div>
                                            )}

                                            <div className="flex items-center gap-2 pt-2 border-t">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleEdit(jobTitle)}
                                                    className="flex-1"
                                                >
                                                    <Edit className="mr-1 h-3 w-3" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setDeactivateDialog({ open: true, jobTitle })}
                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {inactiveJobTitles.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-medium text-gray-500 mb-3">Inactive Job Titles</h3>
                                    <div className="space-y-2">
                                        {inactiveJobTitles.map((jobTitle) => (
                                            <div
                                                key={jobTitle.job_title_id}
                                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                            >
                                                <div>
                                                    <p className="font-medium text-gray-900">{jobTitle.title_name}</p>
                                                    <p className="text-xs text-gray-500">{jobTitle.title_code}</p>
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
                            <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">No job titles yet. Create your first job title!</p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Job Title
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{editingJobTitle ? 'Edit Job Title' : 'Add New Job Title'}</DialogTitle>
                        <DialogDescription>
                            {editingJobTitle
                                ? 'Update job title information.'
                                : 'Create a new job title for your organization.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title_name">Title Name *</Label>
                            <Input
                                id="title_name"
                                value={formData.title_name}
                                onChange={(e) => setFormData({ ...formData, title_name: e.target.value })}
                                placeholder="e.g., Software Engineer, HR Manager"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="title_code">Title Code *</Label>
                            <Input
                                id="title_code"
                                value={formData.title_code}
                                onChange={(e) => setFormData({ ...formData, title_code: e.target.value })}
                                placeholder="e.g., SE, HRM"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="level">Organization Level (Optional)</Label>
                            <Input
                                id="level"
                                type="number"
                                min="1"
                                value={formData.level}
                                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                                placeholder="e.g., 1, 2, 3"
                            />
                            <p className="text-xs text-gray-500">Hierarchy level (1=lowest, higher=more senior)</p>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createJobTitle.isPending || updateJobTitle.isPending}
                            >
                                {createJobTitle.isPending || updateJobTitle.isPending
                                    ? 'Saving...'
                                    : editingJobTitle
                                        ? 'Update'
                                        : 'Create'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Job Title</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate{' '}
                            <strong>{deactivateDialog.jobTitle?.title_name}</strong>? It will no longer be available for
                            new employees.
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
