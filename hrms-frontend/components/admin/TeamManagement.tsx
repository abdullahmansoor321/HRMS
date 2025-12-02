'use client'

import { useState } from 'react'
import { useTeams, TeamWithStats } from '@/hooks/useTeams'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { TeamForm } from './TeamForm'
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
import { Building2, Plus, Edit, Trash2 } from 'lucide-react'

export function TeamManagement() {
    const { teams, isLoading, error, deleteTeam } = useTeams()
    const [formOpen, setFormOpen] = useState(false)
    const [editingTeam, setEditingTeam] = useState<TeamWithStats | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        team: TeamWithStats | null
    }>({ open: false, team: null })

    const handleEdit = (team: TeamWithStats) => {
        setEditingTeam(team)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingTeam(null)
        setFormOpen(true)
    }

    const handleDelete = async () => {
        if (deleteDialog.team) {
            await deleteTeam.mutateAsync(deleteDialog.team.team_id)
            setDeleteDialog({ open: false, team: null })
        }
    }

    const canDelete = (team: TeamWithStats) => {
        return (team.employee_count || 0) === 0
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Team Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-red-600">
                            Failed to load teams. Please check your permissions and try again.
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
                    <CardTitle>Team Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Team Management</CardTitle>
                            <CardDescription>
                                Manage organizational teams and their attendance policies ({teams?.length || 0} total)
                            </CardDescription>
                        </div>
                        <Button onClick={handleAdd}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Team
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {teams && teams.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {teams.map((team) => (
                                <Card key={team.team_id} className="hover:shadow-md transition-shadow">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-5 w-5 text-blue-600" />
                                                <CardTitle className="text-lg">{team.team_name}</CardTitle>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-600">Employees:</span>
                                            <Badge variant="outline">{team.employee_count || 0}</Badge>
                                        </div>

                                        {team.AttendancePolicies && (
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-gray-600">Default Policy:</span>
                                                <Badge variant="secondary" className="text-xs">
                                                    {team.AttendancePolicies.policy_name}
                                                </Badge>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 pt-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleEdit(team)}
                                                className="flex-1"
                                            >
                                                <Edit className="mr-1 h-3 w-3" />
                                                Edit
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={!canDelete(team)}
                                                onClick={() => setDeleteDialog({ open: true, team })}
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>

                                        {!canDelete(team) && (
                                            <p className="text-xs text-amber-600">
                                                Cannot delete: Has active employees
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-sm text-gray-500">No teams yet. Create your first team!</p>
                            <Button onClick={handleAdd} className="mt-4">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Team
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            <TeamForm open={formOpen} onOpenChange={setFormOpen} team={editingTeam} />

            <AlertDialog
                open={deleteDialog.open}
                onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Team</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete team <strong>{deleteDialog.team?.team_name}</strong>?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
