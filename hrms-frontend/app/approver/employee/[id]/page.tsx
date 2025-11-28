'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useRouter, useParams } from 'next/navigation'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useRecentActivity } from '@/hooks/useRecentActivity'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'

export default function EmployeeDetailPage() {
    const router = useRouter()
    const params = useParams()
    const employeeId = parseInt(params.id as string)
    const { isLoading: authLoading } = useAuth()

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push('/approver')}
                                className="mb-2"
                            >
                                ← Back to Team
                            </Button>
                            <h1 className="text-2xl font-bold text-gray-900">
                                Employee Attendance Details
                            </h1>
                            <p className="text-sm text-gray-600">Employee ID: {employeeId}</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 gap-6 mb-8">
                    {/* Daily Summary - Pass employeeId */}
                    <EmployeeDailySummary employeeId={employeeId} />
                </div>

                {/* Recent Activity - Pass employeeId */}
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        Recent Activity
                    </h2>
                    <EmployeeRecentActivity employeeId={employeeId} />
                </div>
            </main>
        </div>
    )
}

// Wrapper component to pass employeeId to DailySummaryCard
function EmployeeDailySummary({ employeeId }: { employeeId: number }) {
    const { summary, isLoading } = useDailySummary(undefined, employeeId)
    return <DailySummaryCard summary={summary} isLoading={isLoading} />
}

// Wrapper component to pass employeeId to RecentActivityList
function EmployeeRecentActivity({ employeeId }: { employeeId: number }) {
    const { events, isLoading } = useRecentActivity(10, employeeId)
    return <RecentActivityList events={events} isLoading={isLoading} />
}
