'use client'

import { useOrgSummary } from '@/hooks/useOrgSummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function OrgSummaryCards() {
    const { summary, isLoading } = useOrgSummary()

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
            </div>
        )
    }

    if (!summary) {
        return (
            <div className="text-center py-8">
                <p className="text-sm text-gray-500">No summary data available</p>
            </div>
        )
    }

    const cards = [
        {
            title: 'Total Employees',
            value: summary.total_employees,
            icon: '👥',
            color: 'bg-blue-50 text-blue-600',
        },
        {
            title: 'Total Departments',
            value: summary.total_departments,
            icon: '🏢',
            color: 'bg-purple-50 text-purple-600',
        },
        {
            title: 'Present Today',
            value: summary.present_today,
            icon: '✅',
            color: 'bg-green-50 text-green-600',
        },
        {
            title: 'Absent Today',
            value: summary.absent_today,
            icon: '❌',
            color: 'bg-red-50 text-red-600',
        },
        {
            title: 'Late Arrivals',
            value: summary.late_arrivals,
            icon: '⏰',
            color: 'bg-yellow-50 text-yellow-600',
        },
        {
            title: 'Early Departures',
            value: summary.early_departures,
            icon: '🚪',
            color: 'bg-orange-50 text-orange-600',
        },
        {
            title: 'Violations Today',
            value: summary.violations_today,
            icon: '⚠️',
            color: 'bg-red-50 text-red-600',
        },
        {
            title: 'Avg Worked Hours',
            value: `${summary.avg_worked_hours.toFixed(1)}h`,
            icon: '📊',
            color: 'bg-indigo-50 text-indigo-600',
        },
    ]

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {cards.map((card, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-4 md:p-6">
                        <CardTitle className="text-xs md:text-sm font-medium text-gray-600">
                            {card.title}
                        </CardTitle>
                        <span className={`text-xl md:text-2xl p-1.5 md:p-2 rounded-lg ${card.color}`}>
                            {card.icon}
                        </span>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
                        <div className="text-2xl md:text-3xl font-bold">{card.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
