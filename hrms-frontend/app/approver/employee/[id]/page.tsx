'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useRouter, useParams } from 'next/navigation'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useEmployeeDetails } from '@/hooks/useEmployeeDetails'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { format } from 'date-fns'

export default function EmployeeDetailPage() {
    const router = useRouter()
    const params = useParams()
    const employeeId = parseInt(params.id as string)
    const { isLoading: authLoading } = useAuth()
    const { employee, isLoading: employeeLoading } = useEmployeeDetails(employeeId)

    if (authLoading || employeeLoading) {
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
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push('/approver')}
                                className="mb-2 -ml-2"
                            >
                                ← Back to Team
                            </Button>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                                    <span className="text-indigo-600 font-bold text-lg">
                                        {employee?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                                    </span>
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">
                                        {employee?.name || 'Employee Details'}
                                    </h1>
                                    <p className="text-sm text-gray-600">
                                        {employee?.job_title || 'No Job Title'} • {employee?.department_name || 'No Department'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant={employee?.is_active ? 'default' : 'secondary'} className={employee?.is_active ? 'bg-green-500' : ''}>
                                {employee?.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Employee Info Card */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Employee Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-xs text-muted-foreground">Email</p>
                                <p className="text-sm font-medium">{employee?.email || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Contact</p>
                                <p className="text-sm font-medium">{employee?.contact_no || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Policy</p>
                                <p className="text-sm font-medium">{employee?.policy_name || 'Default Policy'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Joined</p>
                                <p className="text-sm font-medium">
                                    {employee?.joined_at ? format(new Date(employee.joined_at), 'dd MMM yyyy') : '-'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Daily Summary - Today's Stats */}
                    <div className="lg:col-span-2">
                        <EmployeeDailySummary employeeId={employeeId} />
                    </div>
                </div>

                {/* Tabs for different views */}
                <Tabs defaultValue="attendance" className="space-y-6">
                    <TabsList className="bg-white border shadow-sm">
                        <TabsTrigger value="attendance">Attendance History</TabsTrigger>
                        <TabsTrigger value="activity">Recent Activity</TabsTrigger>
                    </TabsList>

                    {/* Attendance History Tab */}
                    <TabsContent value="attendance" className="space-y-6">
                        <AttendanceSummaryTable employeeId={employeeId} />
                    </TabsContent>

                    {/* Recent Activity Tab */}
                    <TabsContent value="activity" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Activity</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <EmployeeRecentActivity employeeId={employeeId} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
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
    return <RecentActivityList employeeId={employeeId} limit={20} />
}
