'use client'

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
            <h2 className="text-xl font-bold text-slate-900 truncate">
                Good {getGreeting()}, {firstName}! 👋
            </h2>
            <p className="text-sm text-slate-500 hidden sm:block">
                {getFormattedDate()}
            </p>
        </div>
    )
}
