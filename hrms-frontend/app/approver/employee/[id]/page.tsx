'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useRouter, useParams } from 'next/navigation'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useEmployeeDetails } from '@/hooks/useEmployeeDetails'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { format } from 'date-fns'
import { ArrowLeft, Mail, Phone, Briefcase, Building2, FileText, Calendar, User } from 'lucide-react'

export default function EmployeeDetailPage() {
    const router = useRouter()
    const params = useParams()
    const employeeId = parseInt(params.id as string)
    const { isLoading: authLoading } = useAuth()
    const { employee, isLoading: employeeLoading } = useEmployeeDetails(employeeId)

    if (authLoading || employeeLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <header className="bg-white shadow">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                        <Skeleton className="h-8 w-48 mb-2" />
                        <Skeleton className="h-12 w-64" />
                    </div>
                </header>
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <Skeleton className="h-64" />
                        <Skeleton className="h-64 lg:col-span-2" />
                    </div>
                </main>
            </div>
        )
    }

    const getInitials = (name: string | null | undefined) => {
        if (!name) return '?'
        return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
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
                                className="mb-2 -ml-2 text-gray-600 hover:text-gray-900"
                            >
                                <ArrowLeft className="h-4 w-4 mr-1" />
                                Back to Team
                            </Button>
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                    <span className="text-white font-bold text-xl">
                                        {getInitials(employee?.name)}
                                    </span>
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">
                                        {employee?.name || 'Unknown Employee'}
                                    </h1>
                                    <p className="text-sm text-gray-600 flex items-center gap-2">
                                        <Briefcase className="h-4 w-4" />
                                        {employee?.job_title || 'No Job Title'} 
                                        <span className="text-gray-300">•</span>
                                        <Building2 className="h-4 w-4" />
                                        {employee?.department_name || 'No Department'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge 
                                variant={employee?.is_active ? 'default' : 'secondary'} 
                                className={`${employee?.is_active ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-400'} px-3 py-1`}
                            >
                                {employee?.is_active ? '● Active' : '○ Inactive'}
                            </Badge>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Employee Info Card & Daily Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    <Card className="lg:col-span-1 shadow-md">
                        <CardHeader className="border-b bg-gray-50">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Employee Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-5">
                            <div className="flex items-start gap-3">
                                <Mail className="h-5 w-5 text-gray-400 mt-0.5" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Email</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {employee?.email || <span className="text-gray-400 italic">Not provided</span>}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Phone className="h-5 w-5 text-gray-400 mt-0.5" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Contact</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {employee?.contact_no || <span className="text-gray-400 italic">Not provided</span>}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <FileText className="h-5 w-5 text-gray-400 mt-0.5" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Policy</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {employee?.policy_name || 'Default Policy'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Joined</p>
                                    <p className="text-sm font-medium text-gray-900">
                                        {employee?.joined_at 
                                            ? format(new Date(employee.joined_at), 'MMMM d, yyyy')
                                            : <span className="text-gray-400 italic">Not available</span>
                                        }
                                    </p>
                                </div>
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
                        <Card className="shadow-md">
                            <CardHeader className="border-b bg-gray-50">
                                <CardTitle className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Recent Activity
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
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
