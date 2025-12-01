'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AttendanceWidget } from '@/components/attendance/AttendanceWidget'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { MyRequestsHistory } from '@/components/attendance/MyRequestsHistory'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function EmployeeDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const [activeTab, setActiveTab] = useState('overview')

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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                Employee Dashboard
                            </h1>
                            <p className="text-sm text-gray-600">
                                Welcome, {profile?.name} • {profile?.Departments?.department_name || 'No Department'}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-4">
                            <MissingEntryModal />
                            <Button onClick={signOut} variant="outline" size="sm">
                                Sign Out
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Today's Overview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Attendance Widget - Check In/Out */}
                    <div className="md:col-span-1">
                        <AttendanceWidget />
                    </div>

                    {/* Daily Summary - Today's Stats */}
                    <div className="md:col-span-2">
                        <DailySummaryCard />
                    </div>
                </div>

                {/* Tabs for different views */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <TabsList className="bg-white border shadow-sm">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="attendance">Attendance History</TabsTrigger>
                        <TabsTrigger value="requests">My Requests</TabsTrigger>
                    </TabsList>

                    {/* Overview Tab - Recent Activity */}
                    <TabsContent value="overview" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Activity</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <RecentActivityList limit={10} />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Attendance History Tab - Full Summary Table */}
                    <TabsContent value="attendance" className="space-y-6">
                        <AttendanceSummaryTable />
                    </TabsContent>

                    {/* My Requests Tab - Missing Entry Request History */}
                    <TabsContent value="requests" className="space-y-6">
                        <MyRequestsHistory />
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    )
}

export default function EmployeeDashboard() {
    return (
        <ProtectedRoute requiredRole="employee">
            <EmployeeDashboardContent />
        </ProtectedRoute>
    )
}
