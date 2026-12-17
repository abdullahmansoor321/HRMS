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
                <div className="space-y-6 animate-fade-in">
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
                <div className="space-y-4 animate-fade-in">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="p-1.5 rounded-lg bg-primary/20">
                            <History className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="text-base font-bold text-foreground tracking-tight">Attendance History</h3>
                    </div>
                    <AttendanceSummaryTable />
                </div>
            )}

            {/* My Requests Tab */}
            {activeTab === 'my-requests' && (
                <div className="space-y-4 animate-fade-in">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="p-1.5 rounded-lg bg-primary/20">
                            <FileText className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="text-base font-bold text-foreground tracking-tight">My Missing Entry Requests</h3>
                    </div>
                    <MyRequestsHistory />
                </div>
            )}
        </>
    )
}
