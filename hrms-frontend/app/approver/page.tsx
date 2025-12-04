'use client'

import { useState } from 'react'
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
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { MyMonthlyStats } from '@/components/attendance/MyMonthlyStats'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { format, startOfWeek } from 'date-fns'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import {
    LogOut,
    FileText,
    Check,
    Users,
    Clock,
    AlertTriangle,
    Calendar,
    ChevronRight,
    ChevronLeft,
    UserCircle,
    ClipboardList,
    User,
    LayoutDashboard,
    History,
    Menu,
    X,
    Building2,
    Briefcase,
    Search,
    HelpCircle,
    Info,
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

// Navigation items
const mainNavItems = [
    { id: 'my-attendance', label: 'My Attendance', icon: Clock },
    { id: 'my-history', label: 'My History', icon: History },
    { id: 'my-requests', label: 'My Requests', icon: FileText },
]

const teamNavItems = [
    { id: 'team-overview', label: 'Team Overview', icon: LayoutDashboard },
    { id: 'team-summary', label: 'Team Summary', icon: Users },
    { id: 'pending-requests', label: 'Pending Requests', icon: ClipboardList },
]

// Tab descriptions for user guidance
const tabDescriptions: Record<string, { title: string; description: string; color: string }> = {
    'team-overview': {
        title: 'Team Overview Dashboard',
        description: 'Get a quick snapshot of your team\'s attendance status. View pending requests that need your attention, team attendance summary, and quickly navigate to detailed views.',
        color: 'blue'
    },
    'team-summary': {
        title: 'Detailed Team Summary',
        description: 'Analyze your team members\' attendance over any date range. Click on any employee row to view their complete attendance history and records.',
        color: 'green'
    },
    'pending-requests': {
        title: 'Pending Approval Requests',
        description: 'Review and process missing entry requests from your team members. Approve valid requests or reject with a reason. Requests are sorted by submission date.',
        color: 'amber'
    },
    'my-attendance': {
        title: 'Your Personal Attendance',
        description: 'Track your own attendance for the day. Check in/out and view your daily summary. Use the "Request Missing Entry" button if needed.',
        color: 'blue'
    },
    'my-history': {
        title: 'Your Attendance History',
        description: 'View your complete attendance records. Analyze your worked hours, violations, and leave days over any time period.',
        color: 'green'
    },
    'my-requests': {
        title: 'Your Missing Entry Requests',
        description: 'Track the status of your own missing entry requests. View pending, approved, and rejected requests.',
        color: 'amber'
    },
}

function ApproverDashboardContent() {
    const { profile, signOut, isLoading: authLoading } = useAuth()
    const { team } = useApproverTeam()
    const { requests, isLoading: requestsLoading } = useApproverRequests()
    const { approve, reject, isApproving, isRejecting } = useApprovalActions()

    // Navigation state
    const [activeTab, setActiveTab] = useState('team-overview')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    // Date range state - default to current week starting from Monday
    const [startDate, setStartDate] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }))
    const [endDate, setEndDate] = useState<Date>(new Date())

    // Selected employee for detailed view
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('')

    // Search state
    const [searchTerm, setSearchTerm] = useState('')

    const { summaries, isLoading: summaryLoading, refetch } = useTeamSummary(startDate, endDate)

    // Filter team members by search term
    const filteredTeam = team?.filter(member =>
        member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || []

    // Filter summaries by search term
    const filteredSummaries = summaries?.filter(member =>
        member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || []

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

    const handleNavClick = (id: string) => {
        setActiveTab(id)
        setMobileMenuOpen(false)
    }

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        )
    }

    const NavItem = ({ item, collapsed }: { item: typeof mainNavItems[0], collapsed: boolean }) => {
        const Icon = item.icon
        const isActive = activeTab === item.id
        const isPendingRequests = item.id === 'pending-requests'

        return (
            <button
                onClick={() => handleNavClick(item.id)}
                className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive
                        ? "bg-blue-100 text-blue-700 shadow-sm"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                    collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
            >
                <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-blue-600")} />
                {!collapsed && (
                    <>
                        <span className="flex-1 text-left">{item.label}</span>
                        {isPendingRequests && pendingRequests.length > 0 && (
                            <Badge variant="destructive" className="h-5 px-1.5 text-xs animate-pulse">
                                {pendingRequests.length}
                            </Badge>
                        )}
                    </>
                )}
                {collapsed && isPendingRequests && pendingRequests.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center">
                        {pendingRequests.length}
                    </span>
                )}
            </button>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Mobile Menu Overlay */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                "fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r shadow-sm flex flex-col transition-all duration-300",
                sidebarCollapsed ? "w-[72px]" : "w-64",
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}>
                {/* Sidebar Header */}
                <div className={cn(
                    "flex items-center gap-3 p-4 border-b",
                    sidebarCollapsed && "justify-center"
                )}>
                    <div className="h-10 w-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md">
                        <Users className="h-6 w-6 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="overflow-hidden">
                            <h1 className="font-bold text-gray-900 truncate">Team Manager</h1>
                            <p className="text-xs text-gray-500 truncate">HRMS Dashboard</p>
                        </div>
                    )}
                    {/* Mobile Close Button */}
                    <button
                        onClick={() => setMobileMenuOpen(false)}
                        className="lg:hidden ml-auto p-1 hover:bg-gray-100 rounded"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* User Profile Card */}
                {!sidebarCollapsed && (
                    <div className="p-3 border-b">
                        <div className="bg-blue-50 rounded-lg p-3">
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                                    <User className="h-6 w-6 text-blue-600" />
                                </div>
                                <div className="overflow-hidden flex-1">
                                    <p className="font-semibold text-gray-900 truncate">{profile?.name}</p>
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <Building2 className="h-3 w-3" />
                                        <span className="truncate">{profile?.Teams?.team_name || 'No Team'}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-blue-600 font-medium">
                                        <Users className="h-3 w-3" />
                                        <span>Team Approver</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-6">
                    {/* Team Management Section */}
                    <div className="space-y-1">
                        {!sidebarCollapsed && (
                            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                Team
                            </p>
                        )}
                        {teamNavItems.map(item => (
                            <div key={item.id} className="relative">
                                <NavItem item={item} collapsed={sidebarCollapsed} />
                            </div>
                        ))}
                    </div>

                    {/* Divider */}
                    <div className="border-t" />

                    {/* My Attendance Section */}
                    <div className="space-y-1">
                        {!sidebarCollapsed && (
                            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                My Attendance
                            </p>
                        )}
                        {mainNavItems.map(item => (
                            <NavItem key={item.id} item={item} collapsed={sidebarCollapsed} />
                        ))}
                    </div>
                </nav>

                {/* Sidebar Footer */}
                <div className="border-t p-3">
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        {sidebarCollapsed ? (
                            <ChevronRight className="h-5 w-5" />
                        ) : (
                            <>
                                <ChevronLeft className="h-5 w-5" />
                                <span>Collapse</span>
                            </>
                        )}
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-h-screen">
                {/* Top Header */}
                <header className="sticky top-0 z-30 bg-white shadow-sm border-b">
                    <div className="px-4 lg:px-6 py-3 flex items-center justify-between gap-4">
                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden p-2 -ml-2 hover:bg-gray-100 rounded-lg"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        {/* Welcome Message */}
                        <div className="flex-1 min-w-0">
                            <h2 className="text-lg font-semibold text-gray-900 truncate">
                                Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {profile?.name?.split(' ')[0]}! 👋
                            </h2>
                            <p className="text-sm text-gray-500 hidden sm:block">
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </p>
                        </div>

                        {/* Quick Stats Badge */}
                        {pendingRequests.length > 0 && (
                            <div
                                className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-lg cursor-pointer hover:bg-orange-100 transition-colors"
                                onClick={() => setActiveTab('pending-requests')}
                            >
                                <ClipboardList className="h-4 w-4 text-orange-600" />
                                <span className="text-sm font-medium text-orange-700">
                                    {pendingRequests.length} pending
                                </span>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2 sm:gap-3">
                            <MissingEntryModal />
                            <Button onClick={signOut} variant="outline" size="sm">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span className="hidden sm:inline">Sign Out</span>
                                <span className="sm:hidden">Exit</span>
                            </Button>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-4 lg:p-6 overflow-auto">
                    {/* Tab Description Card */}
                    {tabDescriptions[activeTab] && (
                        <div className={cn(
                            "mb-6 p-4 rounded-lg border",
                            tabDescriptions[activeTab].color === 'blue' && "bg-blue-50 border-blue-200",
                            tabDescriptions[activeTab].color === 'green' && "bg-green-50 border-green-200",
                            tabDescriptions[activeTab].color === 'amber' && "bg-amber-50 border-amber-200",
                        )}>
                            <div className="flex items-start gap-3">
                                <div className={cn(
                                    "p-2 rounded-lg flex-shrink-0",
                                    tabDescriptions[activeTab].color === 'blue' && "bg-blue-100",
                                    tabDescriptions[activeTab].color === 'green' && "bg-green-100",
                                    tabDescriptions[activeTab].color === 'amber' && "bg-amber-100",
                                )}>
                                    <HelpCircle className={cn(
                                        "h-5 w-5",
                                        tabDescriptions[activeTab].color === 'blue' && "text-blue-600",
                                        tabDescriptions[activeTab].color === 'green' && "text-green-600",
                                        tabDescriptions[activeTab].color === 'amber' && "text-amber-600",
                                    )} />
                                </div>
                                <div>
                                    <h3 className={cn(
                                        "font-semibold",
                                        tabDescriptions[activeTab].color === 'blue' && "text-blue-900",
                                        tabDescriptions[activeTab].color === 'green' && "text-green-900",
                                        tabDescriptions[activeTab].color === 'amber' && "text-amber-900",
                                    )}>{tabDescriptions[activeTab].title}</h3>
                                    <p className={cn(
                                        "text-sm mt-1",
                                        tabDescriptions[activeTab].color === 'blue' && "text-blue-700",
                                        tabDescriptions[activeTab].color === 'green' && "text-green-700",
                                        tabDescriptions[activeTab].color === 'amber' && "text-amber-700",
                                    )}>{tabDescriptions[activeTab].description}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ===== TEAM OVERVIEW ===== */}
                    {activeTab === 'team-overview' && (
                        <div className="space-y-6">
                            {/* Quick Stats Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {/* Team Members */}
                                <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
                                    <CardContent className="p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium text-gray-500">Team Members</p>
                                                <p className="text-2xl font-bold text-gray-900">{team?.length || 0}</p>
                                            </div>
                                            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                                                <Users className="h-6 w-6 text-blue-600" />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Pending Requests */}
                                <Card
                                    className={cn(
                                        "bg-white shadow-sm transition-all cursor-pointer",
                                        pendingRequests.length > 0 ? "hover:shadow-md hover:border-orange-300" : ""
                                    )}
                                    onClick={() => pendingRequests.length > 0 && setActiveTab('pending-requests')}
                                >
                                    <CardContent className="p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium text-gray-500">Pending Requests</p>
                                                <p className={cn("text-2xl font-bold", pendingRequests.length > 0 ? "text-orange-600" : "text-gray-900")}>
                                                    {pendingRequests.length}
                                                </p>
                                            </div>
                                            <div className={cn("h-12 w-12 rounded-full flex items-center justify-center",
                                                pendingRequests.length > 0 ? "bg-orange-100" : "bg-gray-100")}>
                                                <ClipboardList className={cn("h-6 w-6", pendingRequests.length > 0 ? "text-orange-600" : "text-gray-400")} />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                            </div>

                            {/* Pending Requests Quick View */}
                            {pendingRequests.length > 0 && (
                                <Card className="shadow-sm border-l-4 border-l-orange-500">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base flex items-center gap-2">
                                                <ClipboardList className="h-5 w-5 text-orange-600" />
                                                Requests Awaiting Your Approval
                                            </CardTitle>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setActiveTab('pending-requests')}
                                                className="text-orange-600 hover:text-orange-700"
                                            >
                                                View All
                                                <ChevronRight className="h-4 w-4 ml-1" />
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-3">
                                            {pendingRequests.slice(0, 3).map((request) => (
                                                <div key={request.request_id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-9 w-9 bg-white rounded-full flex items-center justify-center">
                                                            <UserCircle className="h-5 w-5 text-gray-500" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-gray-900">{request.employee?.name || request.employee_name || 'Unknown'}</p>
                                                            <p className="text-xs text-gray-500">
                                                                {format(new Date(request.date_of_entry), 'dd MMM')} • {request.entry_type === 'CHECK_IN' ? 'Check In' : 'Check Out'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            onClick={() => approve(request.request_id)}
                                                            disabled={isApproving || isRejecting}
                                                            className="bg-green-600 hover:bg-green-700 h-8"
                                                        >
                                                            <Check className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() => reject(request.request_id)}
                                                            disabled={isApproving || isRejecting}
                                                            className="h-8"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Team Members Quick List */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Users className="h-5 w-5 text-blue-600" />
                                            Your Team
                                        </CardTitle>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setActiveTab('team-summary')}
                                            className="text-blue-600 hover:text-blue-700"
                                        >
                                            View Details
                                            <ChevronRight className="h-4 w-4 ml-1" />
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {summaryLoading ? (
                                        <div className="space-y-3">
                                            <Skeleton className="h-12 w-full" />
                                            <Skeleton className="h-12 w-full" />
                                        </div>
                                    ) : !summaries || summaries.length === 0 ? (
                                        <div className="text-center py-8">
                                            <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                            <p className="text-gray-500">No team members assigned</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {summaries.slice(0, 6).map((member) => (
                                                <div
                                                    key={member.employee_id}
                                                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                                                    onClick={() => {
                                                        setSelectedEmployeeId(String(member.employee_id))
                                                        setActiveTab('team-summary')
                                                    }}
                                                >
                                                    <div className="h-10 w-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                                                        <UserCircle className="h-6 w-6 text-gray-400" />
                                                    </div>
                                                    <div className="overflow-hidden flex-1">
                                                        <p className="font-medium text-gray-900 truncate">{member.name}</p>
                                                        <p className="text-xs text-gray-500">{formatHours(member.total_worked_hours)} logged</p>
                                                    </div>
                                                    {member.total_violation_hours > 0 && (
                                                        <Badge variant="destructive" className="text-xs">
                                                            {formatHours(member.total_violation_hours)}
                                                        </Badge>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* ===== TEAM SUMMARY ===== */}
                    {activeTab === 'team-summary' && (
                        <div className="space-y-6">
                            {/* Date Range Filter */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Users className="h-5 w-5 text-blue-600" />
                                            Team Attendance Summary
                                        </CardTitle>
                                        <DateRangePicker
                                            startDate={startDate}
                                            endDate={endDate}
                                            onStartDateChange={setStartDate}
                                            onEndDateChange={setEndDate}
                                            onApply={handleApply}
                                        />
                                    </div>
                                </CardHeader>

                                {/* Search Bar */}
                                <div className="px-6 pb-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            type="text"
                                            placeholder="Search by employee name or email..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full sm:w-80 pl-10 pr-10 h-10 bg-gray-50 border-gray-200 focus:bg-white transition-colors"
                                        />
                                        {searchTerm && (
                                            <button
                                                onClick={() => setSearchTerm('')}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                    {searchTerm && filteredSummaries && (
                                        <p className="text-xs text-gray-500 mt-2">
                                            Showing {filteredSummaries.length} of {summaries?.length || 0} team members
                                        </p>
                                    )}
                                </div>

                                <CardContent className="p-0">
                                    {summaryLoading ? (
                                        <div className="p-6 space-y-3">
                                            <Skeleton className="h-12 w-full" />
                                            <Skeleton className="h-12 w-full" />
                                            <Skeleton className="h-12 w-full" />
                                        </div>
                                    ) : !filteredSummaries || filteredSummaries.length === 0 ? (
                                        <div className="p-12 text-center">
                                            <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                            <p className="text-lg font-medium text-gray-900">No team members found</p>
                                            <p className="text-sm text-gray-500 mt-1">{searchTerm ? 'Try a different search term' : 'Team members will appear here once assigned'}</p>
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
                                                    {filteredSummaries.map((member) => (
                                                        <TableRow
                                                            key={member.employee_id}
                                                            className={cn(
                                                                "hover:bg-gray-50 transition-colors",
                                                                selectedEmployeeId === String(member.employee_id) && "bg-blue-50 border-l-4 border-l-blue-600"
                                                            )}
                                                        >
                                                            <TableCell>
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-9 w-9 bg-gray-100 rounded-full flex items-center justify-center">
                                                                        <UserCircle className="h-5 w-5 text-gray-400" />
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
                                                            <TableCell className="text-right text-gray-600">{member.leave_days}</TableCell>
                                                            <TableCell className="text-right">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => setSelectedEmployeeId(String(member.employee_id))}
                                                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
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

                            {/* Employee Detail View */}
                            {selectedEmployeeId && (
                                <Card className="shadow-sm border-l-4 border-l-blue-600">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base flex items-center gap-2">
                                                <UserCircle className="h-5 w-5 text-blue-600" />
                                                Daily Attendance: {summaries?.find(s => String(s.employee_id) === selectedEmployeeId)?.name}
                                            </CardTitle>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setSelectedEmployeeId('')}
                                            >
                                                <X className="h-4 w-4 mr-1" />
                                                Close
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <AttendanceSummaryTable employeeId={parseInt(selectedEmployeeId)} />
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}

                    {/* ===== PENDING REQUESTS ===== */}
                    {activeTab === 'pending-requests' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ClipboardList className="h-5 w-5 text-orange-600" />
                                    <h3 className="text-lg font-semibold text-gray-900">Pending Requests</h3>
                                    {pendingRequests.length > 0 && (
                                        <Badge variant="destructive">{pendingRequests.length}</Badge>
                                    )}
                                </div>
                            </div>

                            <Card className="shadow-sm">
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
                                                                    <div className="h-9 w-9 bg-gray-100 rounded-full flex items-center justify-center">
                                                                        <UserCircle className="h-5 w-5 text-gray-400" />
                                                                    </div>
                                                                    <span className="font-medium">{request.employee?.name || request.employee_name || 'Unknown'}</span>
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
                                                                    className={request.entry_type === 'CHECK_IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
                                                                >
                                                                    {request.entry_type === 'CHECK_IN' ? '↓ Check In' : '↑ Check Out'}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Clock className="h-4 w-4 text-gray-400" />
                                                                    <span className="font-mono">{format(new Date(request.proposed_time), 'hh:mm a')}</span>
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
                        </div>
                    )}

                    {/* ===== MY ATTENDANCE ===== */}
                    {activeTab === 'my-attendance' && (
                        <div className="space-y-6">
                            {/* Today's Overview */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-1">
                                    <AttendanceWidget />
                                </div>
                                <div className="lg:col-span-2">
                                    <DailySummaryCard />
                                </div>
                            </div>

                            {/* Monthly Stats Overview */}
                            <MyMonthlyStats />

                            {/* Tabs for History, Activity, Requests */}
                            <Tabs defaultValue="history" className="space-y-4">
                                <TabsList className="bg-white border">
                                    <TabsTrigger value="history">Attendance History</TabsTrigger>
                                    <TabsTrigger value="activity">Recent Activity</TabsTrigger>
                                    <TabsTrigger value="my-requests">My Requests</TabsTrigger>
                                </TabsList>

                                <TabsContent value="history">
                                    <AttendanceSummaryTable />
                                </TabsContent>

                                <TabsContent value="activity">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Recent Activity</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <RecentActivityList limit={10} />
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="my-requests">
                                    <MyRequestsHistory />
                                </TabsContent>
                            </Tabs>
                        </div>
                    )}

                    {/* ===== MY HISTORY ===== */}
                    {activeTab === 'my-history' && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 mb-4">
                                <History className="h-5 w-5 text-blue-600" />
                                <h3 className="text-lg font-semibold text-gray-900">Attendance History</h3>
                            </div>
                            <AttendanceSummaryTable />
                        </div>
                    )}

                    {/* ===== MY REQUESTS ===== */}
                    {activeTab === 'my-requests' && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 mb-4">
                                <FileText className="h-5 w-5 text-blue-600" />
                                <h3 className="text-lg font-semibold text-gray-900">My Missing Entry Requests</h3>
                            </div>
                            <MyRequestsHistory />
                        </div>
                    )}
                </main>

                {/* Footer */}
                <footer className="border-t bg-white mt-auto">
                    <div className="px-4 lg:px-6 py-4">
                        <p className="text-center text-sm text-gray-500">
                            ARY Tech HRMS - Attendance Management System
                        </p>
                    </div>
                </footer>
            </div>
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
