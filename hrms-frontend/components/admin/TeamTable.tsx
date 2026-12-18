'use client'

import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export function TeamTable() {
    const { teams, isLoading, error, refetch } = useAllTeamsDailySummary()

    return (
        <section aria-labelledby="team-presence-heading" aria-busy={isLoading} className="space-y-4">
            <h2 id="team-presence-heading" className="text-lg font-semibold tracking-tight">Team presence</h2>
            {isLoading ? (
                <div role="status" aria-label="Loading team presence" className="space-y-3 border-y border-border py-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
            ) : error ? (
                <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
                    <p role="status" className="text-sm text-attendance-warning">Could not load team presence.</p>
                    <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>
                        Retry presence
                    </Button>
                </div>
            ) : !teams || teams.length === 0 ? (
                <div className="border-y border-border py-6">
                    <p className="text-sm text-muted-foreground">No team data available</p>
                </div>
            ) : (
                <div className="overflow-x-auto border-y border-border">
                    <table className="w-full text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-border text-left text-[11px] font-semibold text-muted-foreground sm:text-xs">
                                <th scope="col" className="py-2.5 pr-2 sm:pr-4">Team</th>
                                <th scope="col" className="px-1.5 py-2.5 text-right sm:px-3">Employees</th>
                                <th scope="col" className="px-1.5 py-2.5 text-right sm:px-3">Open sessions</th>
                                <th scope="col" className="py-2.5 pl-1.5 text-right sm:pl-3">No open session</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teams.map((team) => {
                                const attendanceRate = team.total_employees > 0
                                    ? Math.round((team.present_today / team.total_employees) * 100)
                                    : null

                                return (
                                    <tr key={team.team_id} className="border-b border-border last:border-0">
                                        <th scope="row" className="py-2.5 pr-2 sm:pr-4 text-left font-medium">
                                            <div>
                                                <p className="font-medium text-foreground">{team.team_name}</p>
                                                {attendanceRate !== null && <p className="mt-0.5 text-xs text-muted-foreground">{attendanceRate}% with open sessions</p>}
                                            </div>
                                        </th>
                                        <td className="px-1.5 py-2.5 text-right sm:px-3 tabular-nums">{team.total_employees}</td>
                                        <td className="px-1.5 py-2.5 text-right sm:px-3 tabular-nums">{team.present_today}</td>
                                        <td className="py-2.5 pl-1.5 text-right sm:pl-3 tabular-nums">{team.absent_today}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}
