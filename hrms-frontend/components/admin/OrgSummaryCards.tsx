'use client'

import { useOrgSummary } from '@/hooks/useOrgSummary'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Users,
    Building2,
    CheckCircle2,
    XCircle,
    Clock,
    LogOut,
    AlertTriangle,
    BarChart3
} from 'lucide-react'
import { cn } from '@/lib/utils'

export function OrgSummaryCards() {
    const { summary, isLoading } = useOrgSummary()

    if (isLoading) {
        return (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <Skeleton key={i} className="h-24 md:h-28 w-full rounded-xl" />
                ))}
            </div>
        )
    }

    if (!summary) {
        return (
            <div className="text-center py-8">
                <p className="text-sm text-slate-500">No summary data available</p>
            </div>
        )
    }

    const cards = [
        {
            title: 'Team Strength',
            value: summary.total_employees,
            subtitle: `across ${summary.total_teams} team${summary.total_teams !== 1 ? 's' : ''}`,
            icon: Users,
            gradient: 'from-blue-500 to-indigo-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
            iconBg: 'bg-blue-100',
            darkBg: 'dark:bg-blue-950',
            darkText: 'dark:text-blue-400',
        },
        {
            title: 'Present Today',
            value: summary.present_today,
            subtitle: `${summary.total_employees > 0 ? Math.round((summary.present_today / summary.total_employees) * 100) : 0}% attendance`,
            icon: CheckCircle2,
            gradient: 'from-emerald-500 to-green-600',
            bgColor: 'bg-emerald-50',
            textColor: 'text-emerald-600',
            iconBg: 'bg-emerald-100',
            darkBg: 'dark:bg-emerald-950',
            darkText: 'dark:text-emerald-400',
        },
        {
            title: 'Absent Today',
            value: summary.absent_today,
            subtitle: `${summary.total_employees > 0 ? Math.round((summary.absent_today / summary.total_employees) * 100) : 0}% of team`,
            icon: XCircle,
            gradient: 'from-red-500 to-rose-600',
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
            iconBg: 'bg-red-100',
            darkBg: 'dark:bg-red-950',
            darkText: 'dark:text-red-400',
        },
        {
            title: 'On-Time Rate',
            value: summary.total_employees > 0 
                ? `${Math.round(((summary.present_today - summary.late_arrivals) / summary.total_employees) * 100)}%`
                : '—',
            subtitle: `${summary.late_arrivals} late arrival${summary.late_arrivals !== 1 ? 's' : ''}`,
            icon: Clock,
            gradient: 'from-amber-500 to-orange-600',
            bgColor: 'bg-amber-50',
            textColor: 'text-amber-600',
            iconBg: 'bg-amber-100',
            darkBg: 'dark:bg-amber-950',
            darkText: 'dark:text-amber-400',
        },
        {
            title: 'Early Departures',
            value: summary.early_departures,
            subtitle: 'left before shift end',
            icon: LogOut,
            gradient: 'from-orange-500 to-red-600',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-600',
            iconBg: 'bg-orange-100',
            darkBg: 'dark:bg-orange-950',
            darkText: 'dark:text-orange-400',
        },
        {
            title: 'Avg Daily Hours',
            value: summary.avg_worked_hours.toFixed(1) + 'h',
            subtitle: 'team average',
            icon: BarChart3,
            gradient: 'from-indigo-500 to-purple-600',
            bgColor: 'bg-indigo-50',
            textColor: 'text-indigo-600',
            iconBg: 'bg-indigo-100',
            darkBg: 'dark:bg-indigo-950',
            darkText: 'dark:text-indigo-400',
        },
    ]

    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {cards.map((card, index) => {
                const Icon = card.icon
                return (
                    <Card
                        key={index}
                        className={cn(
                            "group relative overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-300 cursor-default h-full flex flex-col",
                            card.bgColor,
                            card.darkBg
                        )}
                    >
                        {/* Gradient accent bar */}
                        <div className={cn(
                            "absolute top-0 left-0 right-0 h-1 bg-gradient-to-r",
                            card.gradient
                        )} />

                        <CardContent className="p-3 md:p-4 pt-4 flex-1 flex flex-col justify-between">
                            <div className="flex items-start justify-between mb-3">
                                <p className="text-[10px] md:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                    {card.title}
                                </p>
                                <div className={cn(
                                    "h-7 w-7 md:h-8 md:w-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110",
                                    card.iconBg
                                )}>
                                    <Icon className={cn("h-3.5 w-3.5 md:h-4 md:w-4", card.textColor, card.darkText)} />
                                </div>
                            </div>
                            
                            <div>
                                <p className={cn(
                                    "text-2xl md:text-3xl font-bold",
                                    card.textColor,
                                    card.darkText
                                )}>
                                    {card.value}
                                </p>
                                <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                                    {card.subtitle}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}
