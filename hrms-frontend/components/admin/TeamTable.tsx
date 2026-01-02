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
                        <p className="text-sm text-gray-500">No team data available</p>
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
                            <tr className="border-b">
                                <th className="text-left py-3 px-4 font-medium text-gray-700">Team</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Total</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Present</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Absent</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Late</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Avg Hours</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Violations</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teams.map((team) => {
                                const attendanceRate = team.total_employees > 0 
                                    ? ((team.present_today / team.total_employees) * 100).toFixed(0)
                                    : '0'

                                return (
                                    <tr key={team.team_id} className="border-b hover:bg-gray-50 transition-colors">
                                        <td className="py-3 px-4">
                                            <div>
                                                <p className="font-medium text-gray-900">{team.team_name}</p>
                                                <p className="text-xs text-gray-500">{attendanceRate}% attendance</p>
                                            </div>
                                        </td>
                                        <td className="text-center py-3 px-4 text-gray-700">{team.total_employees}</td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                                {team.present_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                                {team.absent_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                                {team.late_count}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4 text-gray-700">
                                            {team.avg_worked_hours.toFixed(1)}h
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            {team.violations_count > 0 ? (
                                                <Badge variant="destructive">{team.violations_count}</Badge>
                                            ) : (
                                                <span className="text-gray-400">-</span>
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
