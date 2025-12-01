'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useTeamSummary } from '@/hooks/useTeamSummary'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { AttendanceWidget } from '@/components/attendance/AttendanceWidget'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { MyRequestsHistory } from '@/components/attendance/MyRequestsHistory'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { format, subDays } from 'date-fns'
import Link from 'next/link'
import {
    LogOut,
    FileText,
    Check,
    Users,
    Clock,
    AlertTriangle,
    Calendar,
    ChevronRight,
    UserCircle,
    ClipboardList,
    User
} from 'lucide-react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { useApprovalActions } from '@/hooks/useApprovalActions'

function ApproverDashboardContent() {
    const { profile, signOut, isLoading: authLoading } = useAuth()
    const { team } = useApproverTeam()
    const { requests, isLoading: requestsLoading } = useApproverRequests()
    const { approve, reject, isApproving, isRejecting } = useApprovalActions()

    // Tab state - "my-attendance" or "team"
    const [activeTab, setActiveTab] = useState('team')

    // Date range state
    const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30))
    const [endDate, setEndDate] = useState<Date>(new Date())

    // Selected employee for detailed view
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('')

    const router = useRouter()
    const { summaries, isLoading: summaryLoading, refetch } = useTeamSummary(startDate, endDate)

    const pendingRequests = requests?.filter(req => req.status === 'PENDING') || []

    const formatHours = (hours: number) => {
        if (hours === 0) return '0h 0m'
        const h = Math.floor(hours)
        const m = Math.round((hours - h) * 60)
        return `${h}h ${m}m`
    }

    const handleApply = () => {
        refetch()
    }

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
            {/* Header - Enhanced styling */}
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 md:py-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between gap-3 sm:gap-4">
                        <div className="flex items-center gap-3 md:gap-4">
                            <div className="h-9 w-9 md:h-10 md:w-10 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Users className="h-5 w-5 md:h-6 md:w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg md:text-xl font-bold text-gray-900">
                                    Team Manager Dashboard
                                </h1>
                                <p className="text-xs md:text-sm text-gray-600">
                                    Welcome back, {profile?.name || profile?.email}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                            <span className="text-xs md:text-sm text-gray-500 hidden lg:block">
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </span>
                            <MissingEntryModal />
                            <Button onClick={signOut} variant="outline" size="sm" className="text-xs md:text-sm">
                                <LogOut className="mr-1 md:mr-2 h-3 w-3 md:h-4 md:w-4" />
                                <span className="hidden xs:inline">Sign Out</span>
                                <span className="xs:hidden">Exit</span>
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 md:py-6">
                {/* Main Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <div className="bg-white rounded-lg shadow-sm border p-1">
                        <TabsList className="bg-transparent w-full justify-start gap-1">
                            <TabsTrigger
                                value="my-attendance"
                                className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white px-4"
                            >
                                <User className="h-4 w-4 mr-2" />
                                My Attendance
                            </TabsTrigger>
                            <TabsTrigger
                                value="team"
                                className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white px-4"
                            >
                                <Users className="h-4 w-4 mr-2" />
                                Team Management
                                {pendingRequests.length > 0 && (
                                    <Badge variant="destructive" className="ml-2 h-5 px-1.5">
                                        {pendingRequests.length}
                                    </Badge>
                                )}
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* ===== MY ATTENDANCE TAB ===== */}
                    <TabsContent value="my-attendance" className="space-y-6">
                        {/* Today's Overview */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-1">
                                <AttendanceWidget />
                            </div>
                            <div className="md:col-span-2">
                                <DailySummaryCard />
                            </div>
                        </div>

                        {/* My Attendance History */}
                        <AttendanceSummaryTable />

                        {/* My Requests */}
                        <Card className="shadow-sm">
                            <CardHeader className="border-b bg-gray-50">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-indigo-600" />
                                    My Requests
                                </CardTitle>
                                <CardDescription>Your missing entry request history</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-4">
                                <MyRequestsHistory />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ===== TEAM MANAGEMENT TAB ===== */}
                    <TabsContent value="team" className="space-y-6">

                        {/* Quick Stats Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {/* Team Members */}
                            <Card className="bg-white shadow-sm">
                                <CardContent className="p-3 md:p-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-xs md:text-sm font-medium text-gray-500">Team Members</p>
                                            <p className="text-xl md:text-2xl font-bold text-gray-900">{team?.length || 0}</p>
                                        </div>
                                        <div className="h-10 w-10 md:h-12 md:w-12 bg-indigo-100 rounded-full flex items-center justify-center">
                                            <Users className="h-5 w-5 md:h-6 md:w-6 text-indigo-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Pending Requests */}
                            <Card className="bg-white shadow-sm">
                                {pendingRequests.length > 0 ? (
                                    <Link href={`/approver/request/${pendingRequests[0].request_id}`} className="block">
                                        <CardContent className="p-3 md:p-4" data-testid="pending-card-link">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-xs md:text-sm font-medium text-gray-500">Pending Requests</p>
                                                    <p className="text-xl md:text-2xl font-bold text-orange-600">{pendingRequests.length}</p>
                                                </div>
                                                <div className="h-10 w-10 md:h-12 md:w-12 bg-orange-100 rounded-full flex items-center justify-center">
                                                    <ClipboardList className="h-5 w-5 md:h-6 md:w-6 text-orange-600" />
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Link>
                                ) : (
                                    <CardContent className="p-3 md:p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-xs md:text-sm font-medium text-gray-500">Pending Requests</p>
                                                <p className="text-xl md:text-2xl font-bold text-orange-600">{pendingRequests.length}</p>
                                            </div>
                                            <div className="h-10 w-10 md:h-12 md:w-12 bg-orange-100 rounded-full flex items-center justify-center">
                                                <ClipboardList className="h-5 w-5 md:h-6 md:w-6 text-orange-600" />
                                            </div>
                                        </div>
                                    </CardContent>
                                )}
                            </Card>
                            <Card className="bg-white shadow-sm">
                                <CardContent className="p-3 md:p-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-xs md:text-sm font-medium text-gray-500">Total Hours (Team)</p>
                                            <p className="text-xl md:text-2xl font-bold text-gray-900">
                                                {formatHours(summaries?.reduce((acc, s) => acc + s.total_worked_hours, 0) || 0)}
                                            </p>
                                        </div>
                                        <div className="h-10 w-10 md:h-12 md:w-12 bg-green-100 rounded-full flex items-center justify-center">
                                            <Clock className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="bg-white shadow-sm">
                                <CardContent className="p-3 md:p-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-xs md:text-sm font-medium text-gray-500">Violations (Team)</p>
                                            <p className="text-xl md:text-2xl font-bold text-red-600">
                                                {formatHours(summaries?.reduce((acc, s) => acc + s.total_violation_hours, 0) || 0)}
                                            </p>
                                        </div>
                                        <div className="h-10 w-10 md:h-12 md:w-12 bg-red-100 rounded-full flex items-center justify-center">
                                            <AlertTriangle className="h-5 w-5 md:h-6 md:w-6 text-red-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* ===== TEAM SUMMARY SECTION ===== */}
                        <Card className="shadow-sm">
                            <CardHeader className="border-b bg-gray-50">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Users className="h-5 w-5 text-indigo-600" />
                                            Team Summary
                                        </CardTitle>
                                        <CardDescription>View attendance summary for your team members</CardDescription>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border">
                                            <Calendar className="h-4 w-4 text-gray-400" />
                                            <Input
                                                type="date"
                                                value={format(startDate, 'yyyy-MM-dd')}
                                                onChange={(e) => setStartDate(new Date(e.target.value))}
                                                className="w-auto h-8 border-0 p-0 focus-visible:ring-0"
                                            />
                                            <span className="text-gray-400">→</span>
                                            <Input
                                                type="date"
                                                value={format(endDate, 'yyyy-MM-dd')}
                                                onChange={(e) => setEndDate(new Date(e.target.value))}
                                                max={format(new Date(), 'yyyy-MM-dd')}
                                                className="w-auto h-8 border-0 p-0 focus-visible:ring-0"
                                            />
                                        </div>
                                        <Button size="sm" onClick={handleApply} className="bg-indigo-600 hover:bg-indigo-700">
                                            Apply
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                {summaryLoading ? (
                                    <div className="p-6 space-y-3">
                                        <Skeleton className="h-12 w-full" />
                                        <Skeleton className="h-12 w-full" />
                                        <Skeleton className="h-12 w-full" />
                                    </div>
                                ) : !summaries || summaries.length === 0 ? (
                                    <div className="p-12 text-center">
                                        <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Users className="h-8 w-8 text-gray-400" />
                                        </div>
                                        <p className="text-lg font-medium text-gray-900">No team members found</p>
                                        <p className="text-sm text-gray-500 mt-1">Team members will appear here once assigned</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-gray-50">
                                                    <TableHead className="font-semibold">Employee</TableHead>
                                                    <TableHead className="text-right font-semibold">Hours Logged</TableHead>
                                                    <TableHead className="text-right font-semibold">Total Violations</TableHead>
                                                    <TableHead className="text-right font-semibold">Leave Days</TableHead>
                                                    <TableHead className="text-right font-semibold">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {summaries.map((member) => (
                                                    <TableRow
                                                        key={member.employee_id}
                                                        className={`hover:bg-gray-50 transition-colors ${selectedEmployeeId === String(member.employee_id) ? 'bg-indigo-50 border-l-4 border-l-indigo-600' : ''}`}
                                                    >
                                                        <TableCell>
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-9 w-9 bg-gray-200 rounded-full flex items-center justify-center">
                                                                    <UserCircle className="h-5 w-5 text-gray-500" />
                                                                </div>
                                                                <div>
                                                                    <p className="font-medium text-gray-900">{member.name}</p>
                                                                    <p className="text-xs text-gray-500">{member.email || 'No email'}</p>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <span className="font-semibold text-gray-900">{formatHours(member.total_worked_hours)}</span>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {member.total_violation_hours > 0 ? (
                                                                <Badge variant="destructive" className="font-mono">
                                                                    {formatHours(member.total_violation_hours)}
                                                                </Badge>
                                                            ) : (
                                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                                                                    0h 0m
                                                                </Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right text-gray-600">{member.exception_days}</TableCell>
                                                        <TableCell className="text-right">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => setSelectedEmployeeId(String(member.employee_id))}
                                                                className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                                                            >
                                                                View Details
                                                                <ChevronRight className="h-4 w-4 ml-1" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* ===== EMPLOYEE DAILY SUMMARY (shown when employee selected) ===== */}
                        {selectedEmployeeId && (
                            <Card className="shadow-sm border-l-4 border-l-indigo-600">
                                <CardHeader className="border-b bg-gray-50">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-lg flex items-center gap-2">
                                                <UserCircle className="h-5 w-5 text-indigo-600" />
                                                Employee Daily Summary
                                            </CardTitle>
                                            <CardDescription>
                                                Viewing: {team?.find(t => String(t.employee_id) === selectedEmployeeId)?.name}
                                            </CardDescription>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setSelectedEmployeeId('')}
                                        >
                                            Close
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-4">
                                    <AttendanceSummaryTable employeeId={parseInt(selectedEmployeeId)} />
                                </CardContent>
                            </Card>
                        )}

                        {/* ===== PENDING REQUESTS SECTION ===== */}
                        <Card className="shadow-sm">
                            <CardHeader className="border-b bg-gray-50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <FileText className="h-5 w-5 text-orange-600" />
                                            Pending Requests
                                            {pendingRequests.length > 0 && (
                                                <Badge variant="destructive" className="ml-2 animate-pulse">
                                                    {pendingRequests.length} Pending
                                                </Badge>
                                            )}
                                        </CardTitle>
                                        <CardDescription>Review and approve missing entry requests from your team</CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                                {requestsLoading ? (
                                    <div className="p-6 space-y-3">
                                        <Skeleton className="h-16 w-full" />
                                        <Skeleton className="h-16 w-full" />
                                    </div>
                                ) : pendingRequests.length === 0 ? (
                                    <div className="p-12 text-center">
                                        <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Check className="h-8 w-8 text-green-600" />
                                        </div>
                                        <p className="text-lg font-medium text-gray-900">All caught up!</p>
                                        <p className="text-sm text-gray-500 mt-1">No pending requests to review</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-gray-50">
                                                    <TableHead className="font-semibold">Employee</TableHead>
                                                    <TableHead className="font-semibold">Date</TableHead>
                                                    <TableHead className="font-semibold">Type</TableHead>
                                                    <TableHead className="font-semibold">Proposed Time</TableHead>
                                                    <TableHead className="font-semibold">Reason</TableHead>
                                                    <TableHead className="text-right font-semibold">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {pendingRequests.map((request) => (
                                                    <TableRow
                                                        key={request.request_id}
                                                        className="hover:bg-orange-50 transition-colors"
                                                    >
                                                        <TableCell>
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-9 w-9 bg-gray-200 rounded-full flex items-center justify-center">
                                                                    <UserCircle className="h-5 w-5 text-gray-500" />
                                                                </div>
                                                                <span className="font-medium">{request.employee_name || 'Unknown'}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <Calendar className="h-4 w-4 text-gray-400" />
                                                                {format(new Date(request.date_of_entry), 'dd MMM yyyy')}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant={request.entry_type === 'CHECK_IN' ? 'default' : 'secondary'}
                                                                className={request.entry_type === 'CHECK_IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
                                                            >
                                                                {request.entry_type === 'CHECK_IN' ? '↓ Check In' : '↑ Check Out'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <Clock className="h-4 w-4 text-gray-400" />
                                                                <span className="font-mono">{format(new Date(request.proposed_time), 'HH:mm')}</span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="max-w-[200px]">
                                                            <p className="truncate text-gray-600" title={request.reason || '-'}>
                                                                {request.reason || '-'}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <div className="flex justify-end gap-2">
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => approve(request.request_id)}
                                                                    disabled={isApproving || isRejecting}
                                                                    className="bg-green-600 hover:bg-green-700"
                                                                >
                                                                    <Check className="h-4 w-4 mr-1" />
                                                                    Approve
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    onClick={() => reject(request.request_id)}
                                                                    disabled={isApproving || isRejecting}
                                                                >
                                                                    Reject
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    )
}

export default function ApproverDashboard() {
    return (
        <ProtectedRoute requiredRole="approver">
            <ApproverDashboardContent />
        </ProtectedRoute>
    )
}
