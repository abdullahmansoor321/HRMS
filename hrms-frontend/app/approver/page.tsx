'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useTeamSummary } from '@/hooks/useTeamSummary'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { SelfDashboard, PendingRequestsSection, TabDescriptionBanner, DashboardHeader, selfDashboardTabDescriptions, adminApproverTabDescriptions, type SelfDashboardTab } from '@/components/dashboard'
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
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary/20 border-t-primary mx-auto"></div>
                        <Users className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-primary animate-pulse" />
                    </div>
                    <p className="text-muted-foreground mt-4 font-medium">Loading...</p>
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
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 relative group",
                    isActive
                        ? "bg-gradient-to-r from-primary/20 to-primary/10 text-primary shadow-sm shadow-primary/10"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
            >
                <div className={cn(
                    "p-1.5 rounded-lg transition-all duration-300",
                    isActive
                        ? "bg-primary/20 shadow-sm shadow-primary/20"
                        : "bg-muted group-hover:bg-accent"
                )}>
                    <Icon className={cn(
                        "h-4 w-4 transition-colors",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                    )} />
                </div>
                {!collapsed && (
                    <>
                        <span className="flex-1 text-left">{item.label}</span>
                        {isPendingRequests && pendingRequests.length > 0 && (
                            <Badge variant="destructive" className="h-5 px-1.5 text-xs animate-pulse-glow">
                                {pendingRequests.length}
                            </Badge>
                        )}
                    </>
                )}
                {collapsed && isPendingRequests && pendingRequests.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-destructive rounded-full text-[10px] text-white flex items-center justify-center animate-pulse">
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
        <div className="min-h-screen flex">
            {/* Mobile Menu Overlay */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                "fixed lg:sticky top-0 left-0 z-50 h-screen glass-card flex flex-col transition-all duration-300",
                sidebarCollapsed ? "w-[72px]" : "w-64",
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}>
                {/* Sidebar Header */}
                <div className={cn(
                    "flex items-center gap-3 p-4 border-b border-border/50",
                    sidebarCollapsed && "justify-center"
                )}>
                    <div className="h-10 w-10 bg-gradient-primary rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/30 glow">
                        <Users className="h-5 w-5 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="flex flex-col">
                            <h2 className="text-base font-bold text-foreground tracking-tight leading-tight">Team Manager</h2>
                            <p className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground/70">HRMS Dashboard</p>
                        </div>
                    )}
                    {/* Mobile Close Button */}
                    <button
                        onClick={() => setMobileMenuOpen(false)}
                        className="lg:hidden ml-auto p-1.5 hover:bg-accent rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-muted-foreground" />
                    </button>
                </div>

                {/* User Profile Card */}
                {!sidebarCollapsed && (
                    <div className="p-3 border-b border-border/50">
                        <div className="bg-gradient-accent rounded-xl p-3 border border-primary/10">
                            <div className="flex items-center gap-3">
                                <div className="h-12 w-12 bg-card rounded-full flex items-center justify-center shadow-md border border-border">
                                    <User className="h-6 w-6 text-primary" />
                                </div>
                                <div className="overflow-hidden flex-1">
                                    <p className="font-semibold text-foreground truncate">{profile?.name}</p>
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Building2 className="h-3 w-3" />
                                        <span className="truncate">{profile?.Teams?.team_name || 'No Team'}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-primary font-medium">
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
                            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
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
                    <div className="border-t border-border/50" />

                    {/* My Attendance Section */}
                    <div className="space-y-1">
                        {!sidebarCollapsed && (
                            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                My Attendance
                            </p>
                        )}
                        {mainNavItems.map(item => (
                            <NavItem key={item.id} item={item} collapsed={sidebarCollapsed} />
                        ))}
                    </div>
                </nav>

                {/* Sidebar Footer */}
                <div className="border-t border-border/50 p-3">
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground rounded-lg transition-colors"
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
                <header className="sticky top-0 z-30 glass border-b border-border/50">
                    <div className="px-4 lg:px-6 py-4 flex items-center justify-between gap-4">
                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden p-2 -ml-2 hover:bg-accent rounded-lg transition-colors"
                        >
                            <Menu className="h-5 w-5 text-foreground" />
                        </button>

                        {/* Welcome Message */}
                        <DashboardHeader userName={profile?.name} />

                        {/* Quick Stats Badge */}
                        {pendingRequests.length > 0 && (
                            <div
                                className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl cursor-pointer hover:bg-amber-500/20 transition-colors"
                                onClick={() => setActiveTab('pending-requests')}
                            >
                                <ClipboardList className="h-4 w-4 text-amber-400" />
                                <span className="text-sm font-medium text-amber-300">
                                    {pendingRequests.length} pending
                                </span>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2 sm:gap-3">
                            <MissingEntryModal />
                            <Button onClick={signOut} variant="outline" size="sm" className="border-border/50 hover:bg-accent hover:border-primary/50 transition-all">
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
                            <Card className="glass-card border-border/50">
                                <CardHeader className="pb-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                        <CardTitle className="text-base flex items-center gap-2 text-foreground">
                                            <div className="p-1.5 rounded-lg bg-primary/20">
                                                <Users className="h-4 w-4 text-primary" />
                                            </div>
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
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            placeholder="Search by employee name or email..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full sm:w-80 pl-10 pr-10 h-10 bg-muted/50 border-border/50 focus:bg-card focus:border-primary/50 transition-colors"
                                        />
                                        {searchTerm && (
                                            <button
                                                onClick={() => setSearchTerm('')}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                    {searchTerm && filteredSummaries && (
                                        <p className="text-xs text-muted-foreground mt-2">
                                            Showing {filteredSummaries.length} of {summaries?.length || 0} team members
                                        </p>
                                    )}
                                </div>

                                <CardContent className="p-0">
                                    {summaryLoading ? (
                                        <div className="p-6 space-y-3">
                                            <Skeleton className="h-12 w-full bg-muted/50" />
                                            <Skeleton className="h-12 w-full bg-muted/50" />
                                            <Skeleton className="h-12 w-full bg-muted/50" />
                                        </div>
                                    ) : !filteredSummaries || filteredSummaries.length === 0 ? (
                                        <div className="p-12 text-center">
                                            <Users className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                                            <p className="text-lg font-medium text-foreground">No team members found</p>
                                            <p className="text-sm text-muted-foreground mt-1">{searchTerm ? 'Try a different search term' : 'Team members will appear here once assigned'}</p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-border/50 hover:bg-transparent">
                                                        <TableHead className="font-semibold text-foreground">Employee</TableHead>
                                                        <TableHead className="text-right font-semibold text-foreground">Hours Logged</TableHead>
                                                        <TableHead className="text-right font-semibold text-foreground">Total Violations</TableHead>
                                                        <TableHead className="text-right font-semibold text-foreground">Leave Days</TableHead>
                                                        <TableHead className="text-right font-semibold text-foreground">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {filteredSummaries.map((member) => (
                                                        <TableRow
                                                            key={member.employee_id}
                                                            className={cn(
                                                                "border-border/50 hover:bg-accent/50 transition-colors",
                                                                selectedEmployeeId === String(member.employee_id) && "bg-primary/10 border-l-2 border-l-primary"
                                                            )}
                                                        >
                                                            <TableCell>
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-9 w-9 bg-muted rounded-full flex items-center justify-center">
                                                                        <UserCircle className="h-5 w-5 text-muted-foreground" />
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-medium text-foreground">{member.name}</p>
                                                                        <p className="text-xs text-muted-foreground">{member.email || 'No email'}</p>
                                                                    </div>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                <span className="font-semibold text-foreground">{formatHours(member.total_worked_hours)}</span>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {member.total_violation_hours > 0 ? (
                                                                    <Badge variant="destructive" className="font-mono">
                                                                        {formatHours(member.total_violation_hours)}
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">
                                                                        0h 0m
                                                                    </Badge>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right text-muted-foreground">{member.leave_days}</TableCell>
                                                            <TableCell className="text-right">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => setSelectedEmployeeId(String(member.employee_id))}
                                                                    className="text-primary hover:text-primary hover:bg-primary/10"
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
                                <Card className="glass-card border-border/50 border-l-2 border-l-primary">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base flex items-center gap-2 text-foreground">
                                                <div className="p-1.5 rounded-lg bg-primary/20">
                                                    <UserCircle className="h-4 w-4 text-primary" />
                                                </div>
                                                Daily Attendance: {summaries?.find(s => String(s.employee_id) === selectedEmployeeId)?.name}
                                            </CardTitle>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setSelectedEmployeeId('')}
                                                className="border-border/50 hover:bg-accent"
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
                <footer className="border-t border-border/50 bg-card/50 mt-auto">
                    <div className="px-4 lg:px-6 py-4">
                        <p className="text-center text-sm text-muted-foreground">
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
