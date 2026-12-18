'use client'

import { useState } from 'react'
import { Building2, Edit, MoreHorizontal, Plus, Search, Trash2, Users } from 'lucide-react'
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
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { TeamWithStats, useTeams } from '@/hooks/useTeams'
import { TeamForm } from './TeamForm'

export function TeamManagement() {
    const { teams, isLoading, error, deleteTeam } = useTeams()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingTeam, setEditingTeam] = useState<TeamWithStats | null>(null)
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; team: TeamWithStats | null }>({ open: false, team: null })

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

    const canDelete = (team: TeamWithStats) => (team.employee_count || 0) === 0

    const filteredTeams = (teams ?? []).filter((team) =>
        team.team_name.toLowerCase().includes(searchTerm.toLowerCase())
        || (team.AttendancePolicies?.policy_name ?? '').toLowerCase().includes(searchTerm.toLowerCase()),
    )

    const totalEmployees = teams?.reduce((acc, t) => acc + (t.employee_count || 0), 0) ?? 0

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Teams & Departments" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load teams.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Teams & Departments"
                    meta={
                        <>
                            <span>{teams?.length ?? 0} teams</span>
                            <span aria-hidden="true">·</span>
                            <span>{totalEmployees} assigned active members</span>
                        </>
                    }
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Create Team
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="teams-table-heading"
                    title="Department directory"
                    count={filteredTeams.length}
                    action={
                        teams && teams.length > 0 ? (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <Input
                                    type="search"
                                    placeholder="Search teams or policies…"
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
                    ) : filteredTeams.length === 0 ? (
                        <EmptyState
                            icon={<Building2 className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No teams match your search' : 'No teams yet'}
                            description={searchTerm ? 'Try a different search term.' : 'Create your first team to organize employees and assign default policies.'}
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={handleAdd}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Create Team
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Team</th>
                                        <th scope="col" className="px-3 py-3 text-right">Members</th>
                                        <th scope="col" className="px-3 py-3">Default Policy</th>
                                        <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredTeams.map((team) => {
                                        const memberCount = team.employee_count || 0
                                        const deletable = canDelete(team)

                                        return (
                                            <tr key={team.team_id} className="hover:bg-muted/25">
                                                <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-semibold text-foreground">
                                                    <div className="flex items-center gap-3">
                                                        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/30 bg-accent text-primary">
                                                            <Building2 className="size-4" aria-hidden="true" />
                                                        </span>
                                                        <span>{team.team_name}</span>
                                                    </div>
                                                </th>
                                                <td className="px-3 py-3.5 text-right font-mono tabular-nums text-foreground">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                                                        {memberCount}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    {team.AttendancePolicies ? (
                                                        <StatusPill tone="gold">{team.AttendancePolicies.policy_name}</StatusPill>
                                                    ) : (
                                                        <StatusPill tone="neutral">Inherits global default</StatusPill>
                                                    )}
                                                </td>
                                                <td className="py-3.5 pl-3 pr-5 text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${team.team_name}`}>
                                                                <MoreHorizontal className="size-4" aria-hidden="true" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-48">
                                                            <DropdownMenuItem onClick={() => handleEdit(team)}>
                                                                <Edit className="mr-2 size-4" aria-hidden="true" />
                                                                Edit Team
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                disabled={!deletable}
                                                                onClick={() => setDeleteDialog({ open: true, team })}
                                                                className="text-destructive focus:text-destructive"
                                                            >
                                                                <Trash2 className="mr-2 size-4" aria-hidden="true" />
                                                                {deletable ? 'Delete Team' : 'Has active members'}
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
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

            <TeamForm open={formOpen} onOpenChange={setFormOpen} team={editingTeam} />

            <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Team</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong className="text-foreground">{deleteDialog.team?.team_name}</strong>? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                            Delete Team
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
