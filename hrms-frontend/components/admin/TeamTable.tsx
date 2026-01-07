'use client'

import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

export function TeamTable() {
    const { teams, isLoading } = useAllTeamsDailySummary()

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Live Feed</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (!teams || teams.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Live Feed</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">No team data available</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Live Feed</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border/50">
                                <th className="text-left py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Team</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Total</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Present</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Absent</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Late</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Avg Hours</th>
                                <th className="text-center py-4 px-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">Violations</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teams.map((team) => {
                                const attendanceRate = team.total_employees > 0
                                    ? ((team.present_today / team.total_employees) * 100).toFixed(0)
                                    : '0'

                                return (
                                    <tr key={team.team_id} className="border-b border-border hover:bg-muted/50 transition-colors">
                                        <td className="py-3 px-4">
                                            <div>
                                                <p className="font-medium text-foreground">{team.team_name}</p>
                                                <p className="text-xs text-muted-foreground">{attendanceRate}% attendance</p>
                                            </div>
                                        </td>
                                        <td className="text-center py-3 px-4 text-foreground">{team.total_employees}</td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                                                {team.present_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/30">
                                                {team.absent_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                                                {team.late_count}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4 text-foreground">
                                            {team.avg_worked_hours.toFixed(1)}h
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            {team.violations_count > 0 ? (
                                                <Badge variant="destructive">{team.violations_count}</Badge>
                                            ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    )
}
