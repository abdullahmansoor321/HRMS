'use client'

import { Layers } from 'lucide-react'
import { EmptyState, ErrorBanner, SectionPanel } from '@/components/dashboard/OverviewPrimitives'
import { Skeleton } from '@/components/ui/skeleton'
import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'
import { cn } from '@/lib/utils'

export function TeamTable() {
    const { teams, isLoading, error, refetch } = useAllTeamsDailySummary()

    return (
        <SectionPanel headingId="team-presence-heading" title="Team presence" count={teams?.length}>
            <div aria-busy={isLoading}>
                {isLoading ? (
                    <div role="status" aria-label="Loading team presence" className="space-y-3 p-5">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                ) : error ? (
                    <ErrorBanner
                        message="Could not load team presence."
                        onRetry={() => void refetch()}
                        retryLabel="Retry presence"
                    />
                ) : !teams || teams.length === 0 ? (
                    <EmptyState
                        icon={<Layers className="size-5" aria-hidden="true" />}
                        title="No team data available"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs sm:text-sm">
                            <thead>
                                <tr className="border-b border-border bg-muted/35 text-left text-[11px] font-medium text-muted-foreground sm:text-xs">
                                    <th scope="col" className="py-2.5 pl-5 pr-2 sm:pr-4">Team</th>
                                    <th scope="col" className="px-2 py-2.5 text-right sm:px-3">Employees</th>
                                    <th scope="col" className="px-2 py-2.5 text-right sm:px-3">Open sessions</th>
                                    <th scope="col" className="py-2.5 pl-2 pr-5 text-right sm:pl-3">No open session</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {teams.map((team) => {
                                    const attendanceRate = team.total_employees > 0
                                        ? Math.round((team.present_today / team.total_employees) * 100)
                                        : null

                                    return (
                                        <tr key={team.team_id} className="hover:bg-muted/25">
                                            <th scope="row" className="py-3 pl-5 pr-2 text-left font-medium sm:pr-4">
                                                <div>
                                                    <p className={cn('font-medium text-foreground', team.team_id === 0 && 'italic text-muted-foreground')}>
                                                        {team.team_name}
                                                    </p>
                                                    {attendanceRate !== null && (
                                                        <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                                                            {attendanceRate}% with open sessions
                                                        </p>
                                                    )}
                                                </div>
                                            </th>
                                            <td className="px-2 py-3 text-right tabular-nums text-muted-foreground sm:px-3">
                                                {team.total_employees}
                                            </td>
                                            <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground sm:px-3">
                                                {team.present_today}
                                            </td>
                                            <td className="py-3 pl-2 pr-5 text-right tabular-nums text-muted-foreground sm:pl-3">
                                                {team.absent_today}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </SectionPanel>
    )
}
