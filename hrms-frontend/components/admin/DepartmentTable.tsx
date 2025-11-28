'use client'

import { useDepartmentSummary } from '@/hooks/useDepartmentSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

export function DepartmentTable() {
    const { departments, isLoading } = useDepartmentSummary()

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Department Overview</CardTitle>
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

    if (!departments || departments.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Department Overview</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <p className="text-sm text-gray-500">No department data available</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Department Overview</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b">
                                <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Total</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Present</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Absent</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Late</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Avg Hours</th>
                                <th className="text-center py-3 px-4 font-medium text-gray-700">Violations</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departments.map((dept) => {
                                const attendanceRate = ((dept.present_today / dept.total_employees) * 100).toFixed(0)

                                return (
                                    <tr key={dept.department_id} className="border-b hover:bg-gray-50 transition-colors">
                                        <td className="py-3 px-4">
                                            <div>
                                                <p className="font-medium text-gray-900">{dept.department_name}</p>
                                                <p className="text-xs text-gray-500">{attendanceRate}% attendance</p>
                                            </div>
                                        </td>
                                        <td className="text-center py-3 px-4 text-gray-700">{dept.total_employees}</td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                                {dept.present_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                                {dept.absent_today}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                                {dept.late_count}
                                            </Badge>
                                        </td>
                                        <td className="text-center py-3 px-4 text-gray-700">
                                            {dept.avg_worked_hours.toFixed(1)}h
                                        </td>
                                        <td className="text-center py-3 px-4">
                                            {dept.violations_count > 0 ? (
                                                <Badge variant="destructive">{dept.violations_count}</Badge>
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
