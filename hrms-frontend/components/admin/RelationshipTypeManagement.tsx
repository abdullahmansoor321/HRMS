'use client'

import { useState } from 'react'
import { Edit, GitBranch, MoreHorizontal, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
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
import { Checkbox } from '@/components/ui/checkbox'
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
import { RelationshipType, useRelationshipTypes } from '@/hooks/useRelationshipTypes'

export function RelationshipTypeManagement() {
    const {
        relationshipTypes,
        isLoading,
        error,
        createRelationshipType,
        updateRelationshipType,
        deleteRelationshipType,
    } = useRelationshipTypes()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingType, setEditingType] = useState<RelationshipType | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; type: RelationshipType | null }>({ open: false, type: null })

    const [formData, setFormData] = useState({ type_name: '', used_for_attendance: false })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const payload = {
            type_name: formData.type_name,
            used_for_attendance: formData.used_for_attendance,
        }
        if (editingType) {
            await updateRelationshipType.mutateAsync({
                relationship_type_id: editingType.relationship_type_id,
                ...payload,
            })
        } else {
            await createRelationshipType.mutateAsync(payload)
        }
        setFormOpen(false)
        setEditingType(null)
    }

    const handleEdit = (type: RelationshipType) => {
        setEditingType(type)
        setFormData({
            type_name: type.type_name,
            used_for_attendance: type.used_for_attendance,
        })
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingType(null)
        setFormData({ type_name: '', used_for_attendance: false })
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.type) {
            await deleteRelationshipType.mutateAsync(deleteDialog.type.relationship_type_id)
            setDeleteDialog({ open: false, type: null })
        }
    }

    const filteredTypes = (relationshipTypes ?? []).filter((t) =>
        t.type_name.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Relationship Types" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load relationship types.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Relationship Types"
                    meta={<span>{relationshipTypes?.length ?? 0} types defined · Controls which reporting links grant attendance approval scope</span>}
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Add Type
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="relationship-types-heading"
                    title="Configured relationship types"
                    count={filteredTypes.length}
                    action={
                        relationshipTypes && relationshipTypes.length > 0 ? (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    type="search"
                                    placeholder="Search relationship types…"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="h-9 pl-9 text-xs"
                                />
                            </div>
                        ) : undefined
                    }
                >
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                        </div>
                    ) : filteredTypes.length === 0 ? (
                        <EmptyState
                            icon={<GitBranch className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No relationship types match your search' : 'No relationship types defined'}
                            description="Define types to categorize reporting relationships."
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={handleAdd}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Add Type
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Type Name</th>
                                        <th scope="col" className="px-3 py-3">Attendance Approval Authority</th>
                                        <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredTypes.map((type) => (
                                        <tr key={type.relationship_type_id} className="hover:bg-muted/25">
                                            <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-mono font-semibold text-foreground">
                                                <div className="flex items-center gap-3">
                                                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-muted/60 text-primary">
                                                        {type.used_for_attendance ? (
                                                            <ShieldCheck className="size-4" aria-hidden="true" />
                                                        ) : (
                                                            <GitBranch className="size-4 text-muted-foreground" aria-hidden="true" />
                                                        )}
                                                    </span>
                                                    <span>{type.type_name}</span>
                                                </div>
                                            </th>
                                            <td className="px-3 py-3.5">
                                                {type.used_for_attendance ? (
                                                    <StatusPill tone="gold">Enabled for Attendance</StatusPill>
                                                ) : (
                                                    <StatusPill tone="neutral">Organizational Only</StatusPill>
                                                )}
                                            </td>
                                            <td className="py-3.5 pl-3 pr-5 text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${type.type_name}`}>
                                                            <MoreHorizontal className="size-4" aria-hidden="true" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-40">
                                                        <DropdownMenuItem onClick={() => handleEdit(type)}>
                                                            <Edit className="mr-2 size-4" aria-hidden="true" />
                                                            Edit Type
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => setDeleteDialog({ open: true, type })}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="mr-2 size-4" aria-hidden="true" />
                                                            Delete Type
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionPanel>
            </div>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingType ? 'Edit Relationship Type' : 'Create Relationship Type'}</DialogTitle>
                        <DialogDescription>
                            {editingType ? 'Update the relationship type details.' : 'Define a new type of reporting relationship.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="type_name">Type Name *</Label>
                            <Input
                                id="type_name"
                                value={formData.type_name}
                                onChange={(e) => setFormData({ ...formData, type_name: e.target.value })}
                                placeholder="e.g., LINE_MANAGER"
                                required
                                className="font-mono"
                            />
                        </div>
                        <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-accent/45 p-4">
                            <Checkbox
                                id="used_for_attendance"
                                checked={formData.used_for_attendance}
                                onCheckedChange={(checked) => setFormData({ ...formData, used_for_attendance: checked as boolean })}
                                className="mt-0.5"
                            />
                            <div>
                                <Label htmlFor="used_for_attendance" className="cursor-pointer text-sm font-medium text-foreground">
                                    Used for Attendance Approval
                                </Label>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Managers assigned under this relationship type can review and approve attendance correction requests.
                                </p>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
                            <Button
                                type="submit"
                                variant="gold"
                                disabled={createRelationshipType.isPending || updateRelationshipType.isPending}
                            >
                                {createRelationshipType.isPending || updateRelationshipType.isPending
                                    ? 'Saving…'
                                    : editingType
                                        ? 'Update Type'
                                        : 'Create Type'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Relationship Type</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong className="text-foreground">{deleteDialog.type?.type_name}</strong>? This may affect existing reporting links.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
