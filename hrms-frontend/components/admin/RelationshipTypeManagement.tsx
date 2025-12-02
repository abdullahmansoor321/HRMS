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
import { GitBranch, Plus, Edit, Trash2, Clock } from 'lucide-react'

export function RelationshipTypeManagement() {
    const {
        relationshipTypes,
        isLoading,
        error,
        createRelationshipType,
        updateRelationshipType,
        deleteRelationshipType,
    } = useRelationshipTypes()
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

    // Reset form when dialog opens/closes or editing type changes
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

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Relationship Type Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">Failed to load relationship types.</p>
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
                    <CardTitle>Relationship Type Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    const attendanceTypes = relationshipTypes?.filter((t) => t.used_for_attendance) || []
    const otherTypes = relationshipTypes?.filter((t) => !t.used_for_attendance) || []

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Relationship Type Management</CardTitle>
                            <CardDescription>
                                Define types of reporting relationships ({relationshipTypes?.length || 0} types)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Type
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {relationshipTypes && relationshipTypes.length > 0 ? (
                        <div className="space-y-6">
                            {/* Attendance-related types */}
                            {attendanceTypes.length > 0 && (
                                <div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <Clock className="h-4 w-4 text-blue-600" />
                                        <h3 className="text-sm font-medium text-gray-700">
                                            Attendance Approval Types
                                        </h3>
                                    </div>
                                    <div className="space-y-2">
                                        {attendanceTypes.map((type) => (
                                            <div
                                                key={type.relationship_type_id}
                                                className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <GitBranch className="h-5 w-5 text-blue-600" />
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-medium text-gray-900">
                                                                {type.type_name}
                                                            </p>
                                                            <Badge className="bg-blue-600">
                                                                Attendance
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-gray-600">
                                                            {type.description || 'No description'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(type)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setDeleteDialog({ open: true, type })
                                                        }
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Other relationship types */}
                            {otherTypes.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-medium text-gray-700 mb-3">
                                        Other Relationship Types
                                    </h3>
                                    <div className="space-y-2">
                                        {otherTypes.map((type) => (
                                            <div
                                                key={type.relationship_type_id}
                                                className="flex items-center justify-between p-4 bg-white border rounded-lg hover:shadow-sm transition-shadow"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <GitBranch className="h-5 w-5 text-gray-400" />
                                                    <div>
                                                        <p className="font-medium text-gray-900">
                                                            {type.type_name}
                                                        </p>
                                                        <p className="text-sm text-gray-600">
                                                            {type.description || 'No description'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(type)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setDeleteDialog({ open: true, type })
                                                        }
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <GitBranch className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">No relationship types defined yet.</p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Type
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingType ? 'Edit Relationship Type' : 'Create Relationship Type'}
                        </DialogTitle>
                        <DialogDescription>
                            {editingType
                                ? 'Update the relationship type details.'
                                : 'Define a new type of reporting relationship.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="type_name">Type Name *</Label>
                            <Input
                                id="type_name"
                                value={formData.type_name}
                                onChange={(e) =>
                                    setFormData({ ...formData, type_name: e.target.value })
                                }
                                placeholder="e.g., LINE_MANAGER"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({ ...formData, description: e.target.value })
                                }
                                placeholder="Describe this relationship type..."
                                rows={3}
                            />
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="used_for_attendance"
                                checked={formData.used_for_attendance}
                                onCheckedChange={(checked) =>
                                    setFormData({
                                        ...formData,
                                        used_for_attendance: checked as boolean,
                                    })
                                }
                            />
                            <Label htmlFor="used_for_attendance" className="text-sm font-normal">
                                Used for Attendance Approval
                            </Label>
                        </div>
                        <p className="text-xs text-gray-500">
                            If checked, managers with this relationship type can approve attendance requests.
                        </p>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    createRelationshipType.isPending ||
                                    updateRelationshipType.isPending
                                }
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

            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Relationship Type</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{deleteDialog.type?.type_name}</strong>?
                            This may affect existing reporting structures. This action cannot be undone.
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
