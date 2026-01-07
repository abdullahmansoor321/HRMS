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
import { Shield, Plus, Edit, Trash2, MoreVertical, XCircle, Search, Crown, UserCheck, User } from 'lucide-react'
import { cn } from '@/lib/utils'

// Role configurations with icons and colors - dark mode compatible
const roleConfigs: Record<string, { icon: React.ComponentType<{ className?: string }>, bgColor: string, textColor: string, iconBg: string }> = {
    admin: {
        icon: Crown,
        bgColor: 'bg-gradient-to-br from-red-500 to-rose-600',
        textColor: 'text-red-400',
        iconBg: 'bg-red-500/20',
    },
    approver: {
        icon: UserCheck,
        bgColor: 'bg-gradient-to-br from-blue-500 to-indigo-600',
        textColor: 'text-blue-400',
        iconBg: 'bg-blue-500/20',
    },
    employee: {
        icon: User,
        bgColor: 'bg-gradient-to-br from-emerald-500 to-teal-600',
        textColor: 'text-emerald-400',
        iconBg: 'bg-emerald-500/20',
    },
}

const getDefaultRoleConfig = () => ({
    icon: Shield,
    bgColor: 'bg-gradient-to-br from-slate-500 to-slate-600',
    textColor: 'text-muted-foreground',
    iconBg: 'bg-muted/50',
})

export function RoleManagement() {
    const { roles, isLoading, error, createRole, updateRole, deleteRole } = useRoles()
    const [searchTerm, setSearchTerm] = useState('')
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
            }
        }
        return {
            role_name: '',
        }
    }, [editingRole])

    const [formData, setFormData] = useState(initialFormData)

    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, formOpen])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            role_name: formData.role_name,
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
            // Prevent deletion of default employee role on the frontend
            if (deleteDialog.role.role_name.toLowerCase() === 'employee') {
                // Show a friendly message and do nothing
                // We don't import toast here directly; use an alert as lightweight fallback
                alert('The default "employee" role cannot be deleted.')
                setDeleteDialog({ open: false, role: null })
                return
            }

            await deleteRole.mutateAsync(deleteDialog.role.role_id)
            setDeleteDialog({ open: false, role: null })
        }
    }

    const getRoleConfig = (roleName: string) => {
        return roleConfigs[roleName.toLowerCase()] || getDefaultRoleConfig()
    }

    const filteredRoles = roles?.filter(role =>
        role.role_name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load roles</p>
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
                        <Skeleton className="h-36 rounded-xl bg-muted/50" />
                        <Skeleton className="h-36 rounded-xl bg-muted/50" />
                        <Skeleton className="h-36 rounded-xl bg-muted/50" />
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
                            <div className="h-11 w-11 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/20">
                                <Shield className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">System Roles</CardTitle>
                                <CardDescription className="text-sm">
                                    {roles?.length || 0} roles defined
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 shadow-lg shadow-violet-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Role
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    {roles && roles.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search roles..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                    )}

                    {filteredRoles && filteredRoles.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {filteredRoles.map((role) => {
                                const config = getRoleConfig(role.role_name)
                                const Icon = config.icon

                                return (
                                    <Card
                                        key={role.role_id}
                                        className="group relative overflow-hidden border-2 border-border/50 hover:border-violet-500/30 transition-all duration-200 hover:shadow-lg"
                                    >
                                        {/* Color bar */}
                                        <div className={cn("absolute top-0 left-0 right-0 h-1", config.bgColor)} />

                                        <CardHeader className="pb-3 pt-5">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "h-11 w-11 rounded-xl flex items-center justify-center",
                                                        config.iconBg
                                                    )}>
                                                        <Icon className={cn("h-5 w-5", config.textColor)} />
                                                    </div>
                                                    <div>
                                                        <CardTitle className="text-base text-foreground">{role.role_name}</CardTitle>
                                                        <Badge variant="outline" className="mt-1 text-xs font-mono">
                                                            ID: {role.role_id}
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
                                                        {/* Disable editing/deleting for the default employee role */}
                                                        {role.role_name.toLowerCase() === 'employee' ? (
                                                            <DropdownMenuItem disabled className="text-muted-foreground cursor-not-allowed">
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit Role
                                                            </DropdownMenuItem>
                                                        ) : (
                                                            <DropdownMenuItem onClick={() => handleEdit(role)}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit Role
                                                            </DropdownMenuItem>
                                                        )}
                                                        <DropdownMenuSeparator />
                                                        {role.role_name.toLowerCase() === 'employee' ? (
                                                            <DropdownMenuItem disabled className="text-muted-foreground cursor-not-allowed">
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete Role
                                                            </DropdownMenuItem>
                                                        ) : (
                                                            <DropdownMenuItem
                                                                onClick={() => setDeleteDialog({ open: true, role })}
                                                                className="text-red-600 focus:text-red-600"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete Role
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </CardHeader>
                                        {/* description removed */}
                                    </Card>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Shield className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm ? 'No roles match your search' : 'No roles defined yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Create roles to control system access'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Create Role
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
                            <div className="h-10 w-10 bg-violet-500/20 rounded-xl flex items-center justify-center">
                                <Shield className="h-5 w-5 text-violet-400" />
                            </div>
                            <DialogTitle className="text-foreground">{editingRole ? 'Edit Role' : 'Create New Role'}</DialogTitle>
                        </div>
                        <DialogDescription>
                            {editingRole
                                ? 'Update role details below.'
                                : 'Add a new role to the system.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="role_name">Role Name *</Label>
                            <Input
                                id="role_name"
                                value={formData.role_name}
                                onChange={(e) =>
                                    setFormData({ ...formData, role_name: e.target.value })
                                }
                                placeholder="e.g., Manager, Supervisor"
                                required
                                className="bg-muted/50 focus:bg-background"
                            />
                        </div>
                        {/* description removed */}
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} className="rounded-lg">
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createRole.isPending || updateRole.isPending}
                                className="bg-violet-600 hover:bg-violet-700 rounded-lg"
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

            {/* Delete Confirmation */}
            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Delete Role</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to delete <strong className="text-foreground">{deleteDialog.role?.role_name}</strong>?
                            This will remove all role assignments. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700 rounded-lg"
                        >
                            Delete Role
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
