'use client'

import { useState } from 'react'
import { Briefcase, Edit, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react'
import {
    EmptyState,
    ErrorBanner,
    PageHeader,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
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
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { JobTitle, useJobTitleManagement } from '@/hooks/useJobTitleManagement'
import { cn } from '@/lib/utils'

export function JobTitleManagement() {
    const { jobTitles, isLoading, error, createJobTitle, updateJobTitle, deactivateJobTitle } = useJobTitleManagement()
    const [searchTerm, setSearchTerm] = useState('')
    const [statusTab, setStatusTab] = useState<'active' | 'inactive'>('active')
    const [formOpen, setFormOpen] = useState(false)
    const [editingJobTitle, setEditingJobTitle] = useState<JobTitle | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{ open: boolean; jobTitle: JobTitle | null }>({ open: false, jobTitle: null })

    const [formData, setFormData] = useState({ title_name: '', title_code: '', level: '' })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const payload = {
            title_name: formData.title_name,
            title_code: formData.title_code,
            level: formData.level ? parseInt(formData.level, 10) : null,
        }
        if (editingJobTitle) {
            await updateJobTitle.mutateAsync({ job_title_id: editingJobTitle.job_title_id, ...payload })
        } else {
            await createJobTitle.mutateAsync(payload)
        }
        setFormOpen(false)
        setEditingJobTitle(null)
    }

    const handleEdit = (jobTitle: JobTitle) => {
        setEditingJobTitle(jobTitle)
        setFormData({
            title_name: jobTitle.title_name,
            title_code: jobTitle.title_code,
            level: jobTitle.level?.toString() || '',
        })
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingJobTitle(null)
        setFormData({ title_name: '', title_code: '', level: '' })
        setFormOpen(true)
    }

    const handleDeactivate = async () => {
        if (deactivateDialog.jobTitle) {
            await deactivateJobTitle.mutateAsync(deactivateDialog.jobTitle.job_title_id)
            setDeactivateDialog({ open: false, jobTitle: null })
        }
    }

    const filtered = (jobTitles ?? []).filter((jt) =>
        jt.title_name.toLowerCase().includes(searchTerm.toLowerCase())
        || jt.title_code.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    const activeTitles = [...filtered.filter((jt) => jt.is_active)].sort((a, b) => (b.level || 0) - (a.level || 0))
    const inactiveTitles = filtered.filter((jt) => !jt.is_active)
    const displayedTitles = statusTab === 'active' ? activeTitles : inactiveTitles
    const maxLevel = Math.max(...(jobTitles ?? []).map((j) => j.level ?? 0), 6)

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Job Titles" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load job titles.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Job Titles"
                    meta={<span>{activeTitles.length} active titles · Ordered by organizational level</span>}
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Add Job Title
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="job-titles-heading"
                    title="Role taxonomy"
                    count={displayedTitles.length}
                    action={
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs">
                                <button
                                    type="button"
                                    onClick={() => setStatusTab('active')}
                                    className={cn(
                                        'rounded-md px-2.5 py-1 font-medium transition-colors',
                                        statusTab === 'active' ? 'bg-accent text-accent-foreground border border-primary/30' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    Active ({activeTitles.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStatusTab('inactive')}
                                    className={cn(
                                        'rounded-md px-2.5 py-1 font-medium transition-colors',
                                        statusTab === 'inactive' ? 'bg-accent text-accent-foreground border border-primary/30' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    Inactive ({inactiveTitles.length})
                                </button>
                            </div>
                        </div>
                    }
                >
                    <div className="border-b border-border bg-muted/25 px-5 py-3">
                        <div className="relative max-w-sm">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <Input
                                type="search"
                                placeholder="Search title name or code…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-9 pl-9 text-xs"
                            />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                        </div>
                    ) : displayedTitles.length === 0 ? (
                        <EmptyState
                            icon={<Briefcase className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No job titles match your search' : `No ${statusTab} job titles`}
                            description={!searchTerm && statusTab === 'active' ? 'Create job titles to define organizational hierarchy.' : undefined}
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Title</th>
                                        <th scope="col" className="px-3 py-3">Code</th>
                                        <th scope="col" className="px-3 py-3">Seniority Level</th>
                                        <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {displayedTitles.map((jt) => {
                                        const pct = jt.level ? Math.min(100, Math.round((jt.level / maxLevel) * 100)) : 0
                                        return (
                                            <tr key={jt.job_title_id} className="hover:bg-muted/25">
                                                <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-semibold text-foreground">
                                                    {jt.title_name}
                                                </th>
                                                <td className="px-3 py-3.5">
                                                    <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                                                        {jt.title_code}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    {jt.level !== null ? (
                                                        <div className="flex max-w-44 items-center gap-3">
                                                            <StatusPill tone="gold">L{jt.level}</StatusPill>
                                                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                                <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">Unranked</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 pl-3 pr-5 text-right">
                                                    {jt.is_active ? (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${jt.title_name}`}>
                                                                    <MoreHorizontal className="size-4" aria-hidden="true" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-44">
                                                                <DropdownMenuItem onClick={() => handleEdit(jt)}>
                                                                    <Edit className="mr-2 size-4" aria-hidden="true" />
                                                                    Edit Title
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => setDeactivateDialog({ open: true, jobTitle: jt })}
                                                                    className="text-destructive focus:text-destructive"
                                                                >
                                                                    <Trash2 className="mr-2 size-4" aria-hidden="true" />
                                                                    Deactivate
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    ) : (
                                                        <StatusPill tone="neutral">Inactive</StatusPill>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionPanel>
            </div>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingJobTitle ? 'Edit Job Title' : 'Add Job Title'}</DialogTitle>
                        <DialogDescription>
                            {editingJobTitle ? 'Update job title metadata.' : 'Create a new job title for your organization.'}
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
                                placeholder="e.g., SWE, HRM"
                                required
                                className="font-mono"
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
                            <p className="text-xs text-muted-foreground">Higher number indicates greater seniority.</p>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
                            <Button type="submit" variant="gold" disabled={createJobTitle.isPending || updateJobTitle.isPending}>
                                {createJobTitle.isPending || updateJobTitle.isPending ? 'Saving…' : editingJobTitle ? 'Update' : 'Create'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deactivateDialog.open} onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Job Title</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate <strong className="text-foreground">{deactivateDialog.jobTitle?.title_name}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-destructive text-white hover:bg-destructive/90">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
