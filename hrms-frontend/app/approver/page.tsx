'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useTeamSummary } from '@/hooks/useTeamSummary'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { SelfDashboard, PendingRequestsSection, TabDescriptionBanner, selfDashboardTabDescriptions, adminApproverTabDescriptions, type SelfDashboardTab } from '@/components/dashboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { startOfWeek } from 'date-fns'
import { cn } from '@/lib/utils'
import {
    LogOut,
    FileText,
    Users,
    Clock,
    ChevronRight,
    ChevronLeft,
    UserCircle,
    ClipboardList,
    User,
    History,
    Menu,
    X,
    Building2,
    Search,
    HelpCircle,
} from 'lucide-react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

// Navigation items for self-attendance
const mainNavItems = [
    { id: 'my-attendance' as SelfDashboardTab, label: 'My Attendance', icon: Clock },
    { id: 'my-history' as SelfDashboardTab, label: 'My History', icon: History },
    { id: 'my-requests' as SelfDashboardTab, label: 'My Requests', icon: FileText },
]

// Navigation items for team management
const teamNavItems = [
    { id: 'pending-requests', label: 'Pending Requests', icon: ClipboardList },
    { id: 'team-summary', label: 'Team Attendance', icon: Users },
]

// Section mapping to shared descriptions
const getSectionInfo = (section: string) => {
    return selfDashboardTabDescriptions[section] || adminApproverTabDescriptions[section]
}

function ApproverDashboardContent() {
    const { profile, signOut, isLoading: authLoading } = useAuth()
    const { team } = useApproverTeam()
    const { requests } = useApproverRequests()

    // Navigation state
    const [activeTab, setActiveTab] = useState<string>('my-attendance')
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

    const NavItem = ({ item, collapsed }: { item: { id: string; label: string; icon: any }, collapsed: boolean }) => {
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

    // Check if current tab is a self-dashboard tab
    const isSelfDashboardTab = mainNavItems.some(item => item.id === activeTab)
    const currentTabInfo = getSectionInfo(activeTab)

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
                    {/* Tab Description Banner (shared component) */}
                    <TabDescriptionBanner tabInfo={currentTabInfo} />

                    {/* ===== PENDING REQUESTS (using shared component) ===== */}
                    {activeTab === 'pending-requests' && (
                        <PendingRequestsSection useAdminDataSource={false} />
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

                    {/* ===== SELF DASHBOARD TABS (using shared component) ===== */}
                    {isSelfDashboardTab && (
                        <SelfDashboard activeTab={activeTab as SelfDashboardTab} />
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
