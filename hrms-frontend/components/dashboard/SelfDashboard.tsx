'use client'

import { AttendanceWidget } from '@/components/attendance/AttendanceWidget'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { MyRequestsHistory } from '@/components/attendance/MyRequestsHistory'
import { MyMonthlyStats } from '@/components/attendance/MyMonthlyStats'
import { History, FileText } from 'lucide-react'

export type SelfDashboardTab = 'my-attendance' | 'my-history' | 'my-requests'

interface SelfDashboardProps {
    activeTab: SelfDashboardTab
}

/**
 * Shared self-dashboard component for personal attendance management.
 * Used by Employee, Approver, and Admin pages.
 * 
 * Renders the appropriate content based on the active tab:
 * - my-attendance: Today's attendance widget, daily summary, monthly stats
 * - my-history: Attendance history table
 * - my-requests: Missing entry requests history
 */
export function SelfDashboard({ activeTab }: SelfDashboardProps) {
    return (
        <>
            {/* My Attendance Tab */}
            {activeTab === 'my-attendance' && (
                <div className="space-y-6">
                    {/* Today's Attendance - Full Width */}
                    <AttendanceWidget />

                    {/* Daily Summary (Worked/Required cards + Work Sessions) */}
                    <DailySummaryCard />

                    {/* Monthly Stats Overview */}
                    <MyMonthlyStats />
                </div>
            )}

            {/* My History Tab */}
            {activeTab === 'my-history' && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-4">
                        <History className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">Attendance History</h3>
                    </div>
                    <AttendanceSummaryTable />
                </div>
            )}

            {/* My Requests Tab */}
            {activeTab === 'my-requests' && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-4">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">My Missing Entry Requests</h3>
                    </div>
                    <MyRequestsHistory />
                </div>
            )}
        </>
    )
}
