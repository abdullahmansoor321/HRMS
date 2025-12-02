'use client'

import { useDailySummary, type DailySummary } from '@/hooks/useDailySummary'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

interface DailySummaryCardProps {
    summary?: DailySummary | null
    isLoading?: boolean
    employeeId?: number
}

export function DailySummaryCard({ summary: propSummary, isLoading: propIsLoading, employeeId }: DailySummaryCardProps = {}) {
    // Use props if provided, otherwise use hook
    const hookData = useDailySummary(undefined, employeeId)
    const summary = propSummary !== undefined ? propSummary : hookData.summary
    const isLoading = propIsLoading !== undefined ? propIsLoading : hookData.isLoading

    const formatHours = (hours: number) => {
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    if (isLoading) {
        return <Skeleton className="h-[200px] w-full rounded-xl" />
    }

    return (
        <Card className="h-full shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today&apos;s Summary</CardTitle>
                {summary && (
                    <Badge
                        variant={
                            summary.status === 'VIOLATION' ? 'destructive' :
                                summary.status === 'OK' ? 'default' :
                                    summary.status === 'WEEKEND' && summary.worked_hours > 0 ? 'default' :
                                        summary.status === 'EXCEPTION_DAY' && summary.worked_hours > 0 ? 'default' :
                                            'outline'
                        }
                        className={
                            summary.status === 'OK' ? 'bg-green-500 hover:bg-green-600' :
                                summary.status === 'WEEKEND' && summary.worked_hours > 0 ? 'bg-blue-500 hover:bg-blue-600' :
                                    summary.status === 'WEEKEND' ? 'bg-gray-100 text-gray-600' :
                                        summary.status === 'EXCEPTION_DAY' && summary.worked_hours > 0 ? 'bg-blue-500 hover:bg-blue-600' : ''
                        }
                    >
                        {summary.status === 'WEEKEND'
                            ? (summary.worked_hours > 0 
                                ? 'Weekend Work' 
                                : 'Weekend')
                            : summary.status === 'EXCEPTION_DAY' 
                                ? (summary.worked_hours > 0 
                                    ? `Worked on ${summary.exception_type || 'Exception Day'}` 
                                    : summary.exception_type || 'Exception Day')
                                : summary.status}
                    </Badge>
                )}
            </CardHeader>
            <CardContent>
                {!summary ? (
                    <div className="text-center py-8">
                        <p className="text-sm text-gray-500">No data available for today</p>
                    </div>
                ) : (
                    <>
                        <div className="mt-4 grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-muted-foreground">Worked Hours</p>
                                <p className="text-2xl font-semibold text-foreground">
                                    {formatHours(summary.worked_hours)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Required Hours</p>
                                <p className="text-lg font-medium text-foreground">
                                    {formatHours(summary.effective_required_hours)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Violation Hours</p>
                                <p className="text-lg font-medium text-foreground">
                                    {formatHours(summary.violation_hours)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Core Absence</p>
                                <p className="text-lg font-medium text-foreground">
                                    {formatHours(summary.core_absence_hours)}
                                </p>
                            </div>
                        </div>
                        {summary.core_hours_window && (
                            <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
                                Core Hours: {summary.core_hours_window}
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    )
}
