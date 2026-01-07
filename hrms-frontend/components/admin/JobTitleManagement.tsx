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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Briefcase, Plus, Edit, Trash2, MoreVertical, Search, XCircle, Layers } from 'lucide-react'
import { cn } from '@/lib/utils'

// Level colors - higher level = more senior (dark mode compatible)
const getLevelStyle = (level: number | null) => {
    if (!level) return { bg: 'bg-muted/50', text: 'text-muted-foreground', bar: 'bg-muted-foreground' }

    if (level >= 5) return { bg: 'bg-amber-500/20', text: 'text-amber-400', bar: 'bg-amber-500' }
    if (level >= 4) return { bg: 'bg-purple-500/20', text: 'text-purple-400', bar: 'bg-purple-500' }
    if (level >= 3) return { bg: 'bg-blue-500/20', text: 'text-blue-400', bar: 'bg-blue-500' }
    if (level >= 2) return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', bar: 'bg-emerald-500' }
    // Level 1 - entry level with cyan color
    return { bg: 'bg-cyan-500/20', text: 'text-cyan-400', bar: 'bg-cyan-500' }
}

export function JobTitleManagement() {
    const { jobTitles, isLoading, error, createJobTitle, updateJobTitle, deactivateJobTitle } = useJobTitleManagement()
    const [searchTerm, setSearchTerm] = useState('')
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

    const filteredJobTitles = jobTitles?.filter(jt =>
        jt.title_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        jt.title_code.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const activeJobTitles = filteredJobTitles?.filter((jt) => jt.is_active) || []
    const inactiveJobTitles = filteredJobTitles?.filter((jt) => !jt.is_active) || []

    // Sort active by level (descending)
    const sortedActiveJobTitles = [...activeJobTitles].sort((a, b) =>
        (b.level || 0) - (a.level || 0)
    )

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load job titles</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card className="glass-card border-border/50">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl bg-muted/50" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40 bg-muted/50" />
                            <Skeleton className="h-4 w-60 bg-muted/50" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                        <Skeleton className="h-28 rounded-xl bg-muted/50" />
                        <Skeleton className="h-28 rounded-xl bg-muted/50" />
                        <Skeleton className="h-28 rounded-xl bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="glass-card border-border/50">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
                                <Briefcase className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Job Titles</CardTitle>
                                <CardDescription className="text-sm">
                                    {activeJobTitles.length} active titles
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 shadow-lg shadow-amber-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Job Title
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    {jobTitles && jobTitles.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search job titles..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                    )}

                    {sortedActiveJobTitles.length > 0 ? (
                        <div className="space-y-6">
                            {/* Active Job Titles Grid */}
                            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                                {sortedActiveJobTitles.map((jobTitle) => {
                                    const levelStyle = getLevelStyle(jobTitle.level)

                                    return (
                                        <div
                                            key={jobTitle.job_title_id}
                                            className="group relative p-4 bg-card border-2 border-border/50 rounded-xl hover:border-amber-500/30 hover:shadow-md transition-all duration-200"
                                        >
                                            {/* Level indicator bar */}
                                            <div className={cn(
                                                "absolute top-0 left-0 right-0 h-1 rounded-t-xl",
                                                levelStyle.bar
                                            )} />

                                            <div className="flex items-start justify-between pt-2">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "h-10 w-10 rounded-xl flex items-center justify-center",
                                                        levelStyle.bg
                                                    )}>
                                                        <Briefcase className={cn("h-5 w-5", levelStyle.text)} />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-foreground">{jobTitle.title_name}</p>
                                                        <Badge variant="outline" className="mt-1 font-mono text-xs">
                                                            {jobTitle.title_code}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44">
                                                        <DropdownMenuItem onClick={() => handleEdit(jobTitle)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit Title
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => setDeactivateDialog({ open: true, jobTitle })}
                                                            className="text-red-600 focus:text-red-600"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Deactivate
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>

                                            {jobTitle.level !== null && (
                                                <div className="mt-3 pt-3 border-t border-border/50">
                                                    <div className="flex items-center gap-2">
                                                        <Layers className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm text-muted-foreground">Level</span>
                                                        <Badge className={cn("ml-auto", levelStyle.bg, levelStyle.text)}>
                                                            {jobTitle.level}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Inactive Job Titles */}
                            {inactiveJobTitles.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                        <XCircle className="h-4 w-4" />
                                        Inactive Titles ({inactiveJobTitles.length})
                                    </h3>
                                    <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                                        {inactiveJobTitles.map((jobTitle) => (
                                            <div
                                                key={jobTitle.job_title_id}
                                                className="flex items-center justify-between p-3 bg-muted/50 border border-border/50 rounded-lg"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                                                    <div>
                                                        <p className="text-sm font-medium text-muted-foreground">{jobTitle.title_name}</p>
                                                        <p className="text-xs text-muted-foreground/70">{jobTitle.title_code}</p>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary" className="text-xs">Inactive</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Briefcase className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm ? 'No job titles match your search' : 'No job titles yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Create job titles to define organizational hierarchy'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Job Title
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit Dialog */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
                                <Briefcase className="h-5 w-5 text-amber-400" />
                            </div>
                            <DialogTitle className="text-foreground">{editingJobTitle ? 'Edit Job Title' : 'Add New Job Title'}</DialogTitle>
                        </div>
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
                                className="bg-muted/50 focus:bg-background"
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
                                className="bg-muted/50 focus:bg-background font-mono"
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
                                className="bg-muted/50 focus:bg-background"
                            />
                            <p className="text-xs text-muted-foreground">
                                Higher number = more senior position
                            </p>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="rounded-lg">
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createJobTitle.isPending || updateJobTitle.isPending}
                                className="bg-amber-600 hover:bg-amber-700 rounded-lg"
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

            {/* Deactivate Confirmation */}
            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Deactivate Job Title</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to deactivate{' '}
                            <strong className="text-foreground">{deactivateDialog.jobTitle?.title_name}</strong>?
                            It will no longer be available for new employees.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-red-600 hover:bg-red-700 rounded-lg">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
