'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRelationshipTypes, RelationshipType } from '@/hooks/useRelationshipTypes'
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
import { Checkbox } from '@/components/ui/checkbox'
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
import {
    GitBranch,
    Plus,
    Edit,
    Trash2,
    Clock,
    MoreVertical,
    Search,
    XCircle,
    UserCheck,
    Link2
} from 'lucide-react'
import { cn } from '@/lib/utils'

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
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        type: RelationshipType | null
    }>({ open: false, type: null })

    const initialFormData = useMemo(() => {
        if (editingType) {
            return {
                type_name: editingType.type_name,
                description: editingType.description || '',
                used_for_attendance: editingType.used_for_attendance,
            }
        }
        return {
            type_name: '',
            description: '',
            used_for_attendance: false,
        }
    }, [editingType])

    const [formData, setFormData] = useState(initialFormData)

    useEffect(() => {
        setFormData(initialFormData)
    }, [initialFormData, formOpen])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const payload = {
            type_name: formData.type_name,
            description: formData.description || null,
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
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingType(null)
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.type) {
            await deleteRelationshipType.mutateAsync(deleteDialog.type.relationship_type_id)
            setDeleteDialog({ open: false, type: null })
        }
    }

    const filteredTypes = relationshipTypes?.filter(t =>
        t.type_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const attendanceTypes = filteredTypes?.filter((t) => t.used_for_attendance) || []
    const otherTypes = filteredTypes?.filter((t) => !t.used_for_attendance) || []

    if (error) {
        return (
            <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-600 font-medium">Failed to load relationship types</p>
                        <p className="text-xs text-red-500 mt-2">
                            {error instanceof Error ? error.message : 'Unknown error'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card className="border-slate-200">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-4 w-60" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-20 w-full rounded-xl" />
                        <Skeleton className="h-20 w-full rounded-xl" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
                                <GitBranch className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">Relationship Types</CardTitle>
                                <CardDescription className="text-sm">
                                    {relationshipTypes?.length || 0} types defined
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 shadow-lg shadow-teal-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Type
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Search */}
                    {relationshipTypes && relationshipTypes.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                placeholder="Search relationship types..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                            />
                        </div>
                    )}

                    {(attendanceTypes.length > 0 || otherTypes.length > 0) ? (
                        <div className="space-y-6">
                            {/* Attendance Types */}
                            {attendanceTypes.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-6 bg-blue-100 rounded-lg flex items-center justify-center">
                                            <Clock className="h-3.5 w-3.5 text-blue-600" />
                                        </div>
                                        <h3 className="text-sm font-medium text-slate-700">
                                            Attendance Approval Types
                                        </h3>
                                        <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                                            {attendanceTypes.length}
                                        </Badge>
                                    </div>
                                    <div className="grid gap-3 md:grid-cols-2">
                                        {attendanceTypes.map((type) => (
                                            <div
                                                key={type.relationship_type_id}
                                                className="group relative p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl hover:shadow-md transition-all duration-200"
                                            >
                                                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-t-xl" />

                                                <div className="flex items-start justify-between pt-2">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                                            <UserCheck className="h-5 w-5 text-blue-600" />
                                                        </div>
                                                        <div>
                                                            <p className="font-semibold text-slate-900">{type.type_name}</p>
                                                            <Badge className="mt-1 bg-blue-600 text-white text-xs">
                                                                Attendance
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
                                                            <DropdownMenuItem onClick={() => handleEdit(type)}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit Type
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => setDeleteDialog({ open: true, type })}
                                                                className="text-red-600 focus:text-red-600"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete Type
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                                <p className="text-sm text-slate-600 mt-3">
                                                    {type.description || 'No description provided'}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Other Types */}
                            {otherTypes.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-6 bg-slate-100 rounded-lg flex items-center justify-center">
                                            <Link2 className="h-3.5 w-3.5 text-slate-600" />
                                        </div>
                                        <h3 className="text-sm font-medium text-slate-500">
                                            Other Relationship Types
                                        </h3>
                                        <Badge variant="secondary">
                                            {otherTypes.length}
                                        </Badge>
                                    </div>
                                    <div className="grid gap-3 md:grid-cols-2">
                                        {otherTypes.map((type) => (
                                            <div
                                                key={type.relationship_type_id}
                                                className="group flex items-center justify-between p-4 bg-white border-2 border-slate-200 rounded-xl hover:border-teal-200 hover:shadow-md transition-all duration-200"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center">
                                                        <GitBranch className="h-5 w-5 text-slate-500" />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{type.type_name}</p>
                                                        <p className="text-sm text-slate-500">
                                                            {type.description || 'No description'}
                                                        </p>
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
                                                        <DropdownMenuItem onClick={() => handleEdit(type)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit Type
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => setDeleteDialog({ open: true, type })}
                                                            className="text-red-600 focus:text-red-600"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Delete Type
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <GitBranch className="h-8 w-8 text-slate-400" />
                            </div>
                            <p className="text-slate-600 font-medium">
                                {searchTerm ? 'No relationship types match your search' : 'No relationship types defined yet'}
                            </p>
                            <p className="text-sm text-slate-500 mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Create types to define reporting relationships'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Type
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
                            <div className="h-10 w-10 bg-teal-100 rounded-xl flex items-center justify-center">
                                <GitBranch className="h-5 w-5 text-teal-600" />
                            </div>
                            <DialogTitle>
                                {editingType ? 'Edit Relationship Type' : 'Create Relationship Type'}
                            </DialogTitle>
                        </div>
                        <DialogDescription>
                            {editingType
                                ? 'Update the relationship type details.'
                                : 'Define a new type of reporting relationship.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="type_name">Type Name *</Label>
                            <Input
                                id="type_name"
                                value={formData.type_name}
                                onChange={(e) =>
                                    setFormData({ ...formData, type_name: e.target.value })
                                }
                                placeholder="e.g., LINE_MANAGER"
                                required
                                className="bg-slate-50 focus:bg-white font-mono"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({ ...formData, description: e.target.value })
                                }
                                placeholder="Describe this relationship type..."
                                rows={3}
                                className="bg-slate-50 focus:bg-white"
                            />
                        </div>
                        <div className="flex items-start space-x-3 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                            <Checkbox
                                id="used_for_attendance"
                                checked={formData.used_for_attendance}
                                onCheckedChange={(checked) =>
                                    setFormData({
                                        ...formData,
                                        used_for_attendance: checked as boolean,
                                    })
                                }
                                className="mt-0.5"
                            />
                            <div>
                                <Label htmlFor="used_for_attendance" className="text-sm font-medium text-slate-900 cursor-pointer">
                                    Used for Attendance Approval
                                </Label>
                                <p className="text-xs text-slate-500 mt-1">
                                    If enabled, managers with this relationship can approve attendance requests.
                                </p>
                            </div>
                        </div>
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                                className="rounded-lg"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    createRelationshipType.isPending ||
                                    updateRelationshipType.isPending
                                }
                                className="bg-teal-600 hover:bg-teal-700 rounded-lg"
                            >
                                {createRelationshipType.isPending ||
                                    updateRelationshipType.isPending
                                    ? 'Saving...'
                                    : editingType
                                        ? 'Update Type'
                                        : 'Create Type'}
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
                            <div className="h-10 w-10 bg-red-100 rounded-xl flex items-center justify-center">
                                <Trash2 className="h-5 w-5 text-red-600" />
                            </div>
                            <AlertDialogTitle>Delete Relationship Type</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to delete <strong className="text-slate-900">{deleteDialog.type?.type_name}</strong>?
                            This may affect existing reporting structures. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700 rounded-lg"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
