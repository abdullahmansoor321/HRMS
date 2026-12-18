'use client'

import { useState } from 'react'
import { Crown, Edit, KeyRound, MoreHorizontal, Plus, Search, Shield, Trash2, User, UserCheck } from 'lucide-react'
import {
    EmptyState,
    ErrorBanner,
    PageHeader,
    SectionPanel,
    StatusPill,
    type SemanticTone,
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
import { Role, useRoles } from '@/hooks/useRoles'

function roleMeta(roleName: string): { icon: typeof Shield; tone: SemanticTone; scope: string } {
    switch (roleName.toLowerCase()) {
        case 'admin':
            return { icon: Crown, tone: 'gold', scope: 'Organization-wide operations, people, policies & access' }
        case 'approver':
            return { icon: UserCheck, tone: 'positive', scope: 'Direct-report attendance oversight & correction approvals' }
        case 'employee':
            return { icon: User, tone: 'neutral', scope: 'Default baseline workspace (protected)' }
        default:
            return { icon: Shield, tone: 'neutral', scope: 'Custom system role' }
    }
}

export function RoleManagement() {
    const { roles, isLoading, error, createRole, updateRole, deleteRole } = useRoles()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingRole, setEditingRole] = useState<Role | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; role: Role | null }>({ open: false, role: null })

    const [formData, setFormData] = useState({ role_name: '' })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const payload = { role_name: formData.role_name }
        if (editingRole) {
            await updateRole.mutateAsync({ role_id: editingRole.role_id, ...payload })
        } else {
            await createRole.mutateAsync(payload)
        }
        setFormOpen(false)
        setEditingRole(null)
    }

    const handleEdit = (role: Role) => {
        setEditingRole(role)
        setFormData({ role_name: role.role_name })
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingRole(null)
        setFormData({ role_name: '' })
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.role) {
            if (deleteDialog.role.role_name.toLowerCase() === 'employee') {
                setDeleteDialog({ open: false, role: null })
                return
            }
            await deleteRole.mutateAsync(deleteDialog.role.role_id)
            setDeleteDialog({ open: false, role: null })
        }
    }

    const filteredRoles = (roles ?? []).filter((role) =>
        role.role_name.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Roles" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load roles.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="System Roles"
                    meta={<span>{roles?.length ?? 0} roles defined · Role capabilities govern workspace permissions</span>}
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Create Role
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="roles-table-heading"
                    title="Defined roles"
                    count={filteredRoles.length}
                    action={
                        roles && roles.length > 0 ? (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    type="search"
                                    placeholder="Search roles…"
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
                            <Skeleton className="h-12 w-full" />
                        </div>
                    ) : filteredRoles.length === 0 ? (
                        <EmptyState
                            icon={<KeyRound className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No roles match your search' : 'No roles defined yet'}
                            description="Create roles to control system access."
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={handleAdd}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Create Role
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Role</th>
                                        <th scope="col" className="px-3 py-3">ID</th>
                                        <th scope="col" className="hidden px-3 py-3 sm:table-cell">Access Scope</th>
                                        <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredRoles.map((role) => {
                                        const meta = roleMeta(role.role_name)
                                        const Icon = meta.icon
                                        const isDefaultEmployee = role.role_name.toLowerCase() === 'employee'

                                        return (
                                            <tr key={role.role_id} className="hover:bg-muted/25">
                                                <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-normal">
                                                    <div className="flex items-center gap-3">
                                                        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/30 bg-accent text-primary">
                                                            <Icon className="size-4" aria-hidden="true" />
                                                        </span>
                                                        <StatusPill tone={meta.tone}>{role.role_name}</StatusPill>
                                                    </div>
                                                </th>
                                                <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                                                    #{role.role_id}
                                                </td>
                                                <td className="hidden px-3 py-3.5 text-xs text-muted-foreground sm:table-cell">
                                                    {meta.scope}
                                                </td>
                                                <td className="py-3.5 pl-3 pr-5 text-right">
                                                    {isDefaultEmployee ? (
                                                        <span className="text-xs text-muted-foreground">Protected</span>
                                                    ) : (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${role.role_name}`}>
                                                                    <MoreHorizontal className="size-4" aria-hidden="true" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-40">
                                                                <DropdownMenuItem onClick={() => handleEdit(role)}>
                                                                    <Edit className="mr-2 size-4" aria-hidden="true" />
                                                                    Edit Role
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => setDeleteDialog({ open: true, role })}
                                                                    className="text-destructive focus:text-destructive"
                                                                >
                                                                    <Trash2 className="mr-2 size-4" aria-hidden="true" />
                                                                    Delete Role
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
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
                        <DialogTitle>{editingRole ? 'Edit Role' : 'Create Role'}</DialogTitle>
                        <DialogDescription>
                            {editingRole ? 'Update role details below.' : 'Add a new role to the system.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="role_name">Role Name *</Label>
                            <Input
                                id="role_name"
                                value={formData.role_name}
                                onChange={(e) => setFormData({ ...formData, role_name: e.target.value })}
                                placeholder="e.g., Manager, Supervisor"
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
                            <Button type="submit" variant="gold" disabled={createRole.isPending || updateRole.isPending}>
                                {createRole.isPending || updateRole.isPending ? 'Saving…' : editingRole ? 'Update Role' : 'Create Role'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Role</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong className="text-foreground">{deleteDialog.role?.role_name}</strong>? This removes all associated role assignments.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                            Delete Role
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
