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
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground truncate tracking-tight">
                Good {getGreeting()}, {firstName}! 👋
            </h1>
            <p className="text-sm lg:text-base text-muted-foreground hidden sm:block mt-1">
                {getFormattedDate()}
            </p>
        </div>
    )
}
