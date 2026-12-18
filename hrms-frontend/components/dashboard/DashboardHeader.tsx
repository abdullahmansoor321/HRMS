'use client'

import Link from 'next/link'

interface DashboardHeaderProps {
    userName?: string
}

/**
 * Shared dashboard header component that displays a time-based greeting
 * and current date across all role-based dashboards (Employee, Approver, Admin)
 */
export function DashboardHeader({ userName }: DashboardHeaderProps) {
    const getGreeting = () => {
        const hour = new Date().getHours()
        if (hour < 12) return 'Morning'
        if (hour < 17) return 'Afternoon'
        return 'Evening'
    }

    const getFormattedDate = () => {
        return new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        })
    }

    const firstName = userName?.split(' ')[0] || 'User'

    return (
        <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground truncate tracking-tight">
                Good {getGreeting()}, {firstName}! 👋
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <p className="hidden sm:block">{getFormattedDate()}</p>
                <Link href="/attendance/today" className="font-medium text-primary underline-offset-4 hover:underline focus-visible:underline">Open Today</Link>
            </div>
        </div>
    )
}
