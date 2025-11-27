'use client'

import { useAuth } from '@/contexts/AuthContext'
import { AttendanceWidget } from '@/components/attendance/AttendanceWidget'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { Button } from '@/components/ui/button'

export default function EmployeeDashboard() {
    const { profile, signOut, isLoading } = useAuth()

    if (isLoading) {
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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Employee Dashboard
                        </h1>
                        <p className="text-sm text-gray-600">Welcome, {profile?.name}</p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <MissingEntryModal />
                        <span className="hidden sm:inline text-sm text-gray-600 border-l pl-4 ml-2">
                            {profile?.Departments?.department_name || 'No Department'}
                        </span>
                        <Button onClick={signOut} variant="outline" size="sm">
                            Sign Out
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Attendance Widget */}
                    <div className="md:col-span-1">
                        <AttendanceWidget />
                    </div>

                    {/* Daily Summary */}
                    <div className="md:col-span-2">
                        <DailySummaryCard />
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        Recent Activity
                    </h2>
                    <RecentActivityList />
                </div>
            </main>
        </div>
    )
}
