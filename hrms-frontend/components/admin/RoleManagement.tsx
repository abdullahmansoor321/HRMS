'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRoles, Role } from '@/hooks/useRoles'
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
import { Textarea } from '@/components/ui/textarea'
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
import { Shield, Plus, Edit, Trash2 } from 'lucide-react'

export function RoleManagement() {
    const { roles, isLoading, error, createRole, updateRole, deleteRole } = useRoles()
    const [formOpen, setFormOpen] = useState(false)
    const [editingRole, setEditingRole] = useState<Role | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; role: Role | null }>({
        open: false,
        role: null,
    })

    const initialFormData = useMemo(() => {
        if (editingRole) {
            return {
                role_name: editingRole.role_name,
                description: editingRole.description || '',
            }
        }
        return {
            role_name: '',
            description: '',
        }
    }, [editingRole])

    const [formData, setFormData] = useState(initialFormData)

    // Reset form when dialog opens/closes or editing role changes
    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, formOpen])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            role_name: formData.role_name,
            description: formData.description || null,
        }

        if (editingRole) {
            await updateRole.mutateAsync({
                role_id: editingRole.role_id,
                ...payload,
            })
        } else {
            await createRole.mutateAsync(payload)
        }

        setFormOpen(false)
        setEditingRole(null)
    }

    const handleEdit = (role: Role) => {
        setEditingRole(role)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingRole(null)
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.role) {
            await deleteRole.mutateAsync(deleteDialog.role.role_id)
            setDeleteDialog({ open: false, role: null })
        }
    }

    const getRoleColor = (roleName: string) => {
        switch (roleName.toLowerCase()) {
            case 'admin':
                return 'bg-red-100 text-red-700 border-red-200'
            case 'approver':
                return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'employee':
                return 'bg-green-100 text-green-700 border-green-200'
            default:
                return 'bg-gray-100 text-gray-700 border-gray-200'
        }
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Role Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">Failed to load roles.</p>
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
                    <CardTitle>Role Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                            <CardTitle className="text-base md:text-lg">Role Management</CardTitle>
                            <CardDescription className="text-xs md:text-sm">
                                Manage system roles and permissions ({roles?.length || 0} roles)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd} className="w-full sm:w-auto text-xs md:text-sm">
                            <Plus className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                            Add Role
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {roles && roles.length > 0 ? (
                        <div className="grid gap-3 md:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                            {roles.map((role) => (
                                <Card key={role.role_id} className="hover:shadow-md transition-shadow">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Shield className="h-4 w-4 md:h-5 md:w-5 text-blue-600 flex-shrink-0" />
                                                <CardTitle className="text-sm md:text-base truncate">{role.role_name}</CardTitle>
                                            </div>
                                            <Badge variant="outline" className={`${getRoleColor(role.role_name)} text-[10px] md:text-xs whitespace-nowrap flex-shrink-0`}>
                                                ID: {role.role_id}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <p className="text-xs md:text-sm text-gray-600 line-clamp-2">
                                            {role.description || 'No description provided'}
                                        </p>

                                        <div className="flex items-center gap-2 pt-2 border-t">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleEdit(role)}
                                                className="flex-1 text-xs md:text-sm"
                                            >
                                                <Edit className="mr-1 h-3 w-3" />
                                                Edit
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setDeleteDialog({ open: true, role })}
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs md:text-sm px-2 md:px-3"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 md:py-12">
                            <Shield className="h-10 w-10 md:h-12 md:w-12 text-gray-400 mx-auto mb-3 md:mb-4" />
                            <p className="text-xs md:text-sm text-gray-500">No roles defined yet.</p>
                            <Button onClick={handleAdd} className="mt-3 md:mt-4 text-xs md:text-sm">
                                <Plus className="mr-2 h-3 w-3 md:h-4 md:w-4" />
                                Add Role
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md max-w-[95vw] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-base md:text-lg">{editingRole ? 'Edit Role' : 'Create New Role'}</DialogTitle>
                        <DialogDescription className="text-xs md:text-sm">
                            {editingRole
                                ? 'Update role details below.'
                                : 'Add a new role to the system.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="role_name" className="text-xs md:text-sm">Role Name *</Label>
                            <Input
                                id="role_name"
                                value={formData.role_name}
                                onChange={(e) =>
                                    setFormData({ ...formData, role_name: e.target.value })
                                }
                                placeholder="e.g., Manager"
                                required
                                className="text-xs md:text-sm"
                            />
                        </div>
                        <div>
                            <Label htmlFor="description" className="text-xs md:text-sm">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({ ...formData, description: e.target.value })
                                }
                                placeholder="Brief description of this role's purpose..."
                                rows={3}
                                className="text-xs md:text-sm"
                            />
                        </div>
                        <DialogFooter className="flex-col sm:flex-row gap-2">
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="w-full sm:w-auto text-xs md:text-sm">
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createRole.isPending || updateRole.isPending}
                                className="w-full sm:w-auto text-xs md:text-sm"
                            >
                                {createRole.isPending || updateRole.isPending
                                    ? 'Saving...'
                                    : editingRole
                                        ? 'Update Role'
                                        : 'Create Role'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Role</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{deleteDialog.role?.role_name}</strong>?
                            This will remove all role assignments. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
