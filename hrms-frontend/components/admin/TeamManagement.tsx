'use client'

import { useState } from 'react'
import { useTeams, TeamWithStats } from '@/hooks/useTeams'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Building2, Plus, Edit, Trash2, Users, MoreVertical, FileText, Search, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

// Team color palette - dark mode compatible
const teamColors = [
    { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30', accent: 'bg-blue-500' },
    { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30', accent: 'bg-indigo-500' },
    { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30', accent: 'bg-purple-500' },
    { bg: 'bg-pink-500/20', text: 'text-pink-400', border: 'border-pink-500/30', accent: 'bg-pink-500' },
    { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', accent: 'bg-red-500' },
    { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30', accent: 'bg-orange-500' },
    { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30', accent: 'bg-amber-500' },
    { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', accent: 'bg-emerald-500' },
    { bg: 'bg-teal-500/20', text: 'text-teal-400', border: 'border-teal-500/30', accent: 'bg-teal-500' },
    { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30', accent: 'bg-cyan-500' },
]

const getTeamColor = (teamName: string) => {
    let hash = 0
    for (let i = 0; i < teamName.length; i++) {
        hash = teamName.charCodeAt(i) + ((hash << 5) - hash)
    }
    return teamColors[Math.abs(hash) % teamColors.length]
}

export function TeamManagement() {
    const { teams, isLoading, error, deleteTeam } = useTeams()
    const [searchTerm, setSearchTerm] = useState('')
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

    const filteredTeams = teams?.filter(team =>
        team.team_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        team.AttendancePolicies?.policy_name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const totalEmployees = teams?.reduce((acc, t) => acc + (t.employee_count || 0), 0) || 0

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load teams</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Please check your permissions and try again.'}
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
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <Skeleton className="h-40 rounded-xl bg-muted/50" />
                        <Skeleton className="h-40 rounded-xl bg-muted/50" />
                        <Skeleton className="h-40 rounded-xl bg-muted/50" />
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
                            <div className="h-11 w-11 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
                                <Building2 className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Teams</CardTitle>
                                <CardDescription className="text-sm">
                                    {teams?.length || 0} teams • {totalEmployees} total members
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-lg shadow-purple-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Team
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Search */}
                    {teams && teams.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search teams or policies..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                    )}

                    {filteredTeams && filteredTeams.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {filteredTeams.map((team) => {
                                const colors = getTeamColor(team.team_name)
                                const memberCount = team.employee_count || 0

                                return (
                                    <Card
                                        key={team.team_id}
                                        className={cn(
                                            "group relative overflow-hidden border-2 transition-all duration-200 hover:shadow-lg",
                                            colors.border
                                        )}
                                    >
                                        {/* Color accent bar */}
                                        <div className={cn("absolute top-0 left-0 right-0 h-1", colors.accent)} />

                                        <CardHeader className="pb-3 pt-5">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "h-10 w-10 rounded-xl flex items-center justify-center",
                                                        colors.bg
                                                    )}>
                                                        <Building2 className={cn("h-5 w-5", colors.text)} />
                                                    </div>
                                                    <CardTitle className="text-base text-foreground">{team.team_name}</CardTitle>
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
                                                        <DropdownMenuItem onClick={() => handleEdit(team)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit Team
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => setDeleteDialog({ open: true, team })}
                                                            disabled={!canDelete(team)}
                                                            className="text-red-600 focus:text-red-600"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Delete Team
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            {/* Stats */}
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-center gap-2">
                                                    <div className={cn(
                                                        "h-7 w-7 rounded-lg flex items-center justify-center",
                                                        colors.bg
                                                    )}>
                                                        <Users className={cn("h-3.5 w-3.5", colors.text)} />
                                                    </div>
                                                    <div>
                                                        <p className="text-lg font-bold text-foreground">{memberCount}</p>
                                                        <p className="text-xs text-muted-foreground">Members</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Policy */}
                                            {team.AttendancePolicies ? (
                                                <div className="flex items-center gap-2 p-2.5 bg-muted/50 rounded-lg">
                                                    <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs text-muted-foreground">Default Policy</p>
                                                        <p className="text-sm font-medium text-foreground truncate">
                                                            {team.AttendancePolicies.policy_name}
                                                        </p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2 p-2.5 bg-amber-500/10 rounded-lg border border-amber-500/30">
                                                    <FileText className="h-4 w-4 text-amber-400 flex-shrink-0" />
                                                    <p className="text-sm text-amber-400">No policy assigned</p>
                                                </div>
                                            )}

                                            {/* Delete Warning */}
                                            {!canDelete(team) && (
                                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <span className="h-1 w-1 rounded-full bg-muted-foreground" />
                                                    Remove members before deleting
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Building2 className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm ? 'No teams match your search' : 'No teams yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Create your first team to organize your employees'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Create Team
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <TeamForm open={formOpen} onOpenChange={setFormOpen} team={editingTeam} />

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
                            <AlertDialogTitle className="text-foreground">Delete Team</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to delete <strong className="text-foreground">{deleteDialog.team?.team_name}</strong>?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-lg">
                            Delete Team
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
