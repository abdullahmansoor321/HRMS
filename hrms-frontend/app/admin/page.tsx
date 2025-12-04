'use client'

import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OrgSummaryCards } from '@/components/admin/OrgSummaryCards'
import { OrgSummaryTable } from '@/components/admin/OrgSummaryTable'
import { MonthlyStatsOverview } from '@/components/admin/MonthlyStatsOverview'
import { TeamTable } from '@/components/admin/TeamTable'
import { EmployeeList } from '@/components/admin/EmployeeList'
import { TeamManagement } from '@/components/admin/TeamManagement'
import { PolicyManagement } from '@/components/admin/PolicyManagement'
import { ExceptionDaysManagement } from '@/components/admin/ExceptionDaysManagement'
import { JobTitleManagement } from '@/components/admin/JobTitleManagement'
import { AssignRoleManagement } from '@/components/admin/AssignRoleManagement'
import { ReportingStructureManagement } from '@/components/admin/ReportingStructureManagement'
import { RoleManagement } from '@/components/admin/RoleManagement'
import { RelationshipTypeManagement } from '@/components/admin/RelationshipTypeManagement'
import { AttendanceWidget } from '@/components/attendance/AttendanceWidget'
import { DailySummaryCard } from '@/components/attendance/DailySummaryCard'
import { AttendanceSummaryTable } from '@/components/attendance/AttendanceSummaryTable'
import { RecentActivityList } from '@/components/attendance/RecentActivityList'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { MyRequestsHistory } from '@/components/attendance/MyRequestsHistory'
import { ActivityTicker } from '@/components/admin/ActivityTicker'
import { cn } from '@/lib/utils'
import {
    LayoutDashboard,
    Users,
    Building2,
    FileText,
    Calendar,
    Briefcase,
    UserCheck,
    Network,
    Shield,
    GitBranch,
    LogOut,
    Settings,
    Clock,
    ChevronLeft,
    ChevronRight,
    Menu,
    X,
    Sparkles,
    FolderKanban,
    UserCog,
    ChevronDown,
    Home,
    Layers,
} from 'lucide-react'
import { useState, useEffect } from 'react'

// Reorganized navigation into logical groups with sub-items
const navigationGroups = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: Home,
        description: 'Overview and personal attendance',
        subItems: [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'my-attendance', label: 'My Attendance', icon: Clock },
        ]
    },
    {
        id: 'people',
        label: 'People',
        icon: Users,
        description: 'Manage employees',
        subItems: [
            { id: 'employees', label: 'All Employees', icon: Users },
        ]
    },
    {
        id: 'organization',
        label: 'Organization',
        icon: Building2,
        description: 'Teams and job structure',
        subItems: [
            { id: 'org-summary', label: 'Org Summary', icon: Layers },
            { id: 'teams', label: 'Teams', icon: Building2 },
            { id: 'job-titles', label: 'Job Titles', icon: Briefcase },
        ]
    },
    {
        id: 'policies',
        label: 'Policies',
        icon: FileText,
        description: 'Attendance rules and exceptions',
        subItems: [
            { id: 'attendance-policies', label: 'Attendance Policies', icon: FileText },
            { id: 'exceptions', label: 'Exception Days', icon: Calendar },
        ]
    },
    {
        id: 'access',
        label: 'Access Control',
        icon: Shield,
        description: 'Roles and permissions',
        subItems: [
            { id: 'roles', label: 'Roles', icon: Shield },
            { id: 'assign-roles', label: 'Assign Roles', icon: UserCheck },
            { id: 'relationship-types', label: 'Relationship Types', icon: GitBranch },
            { id: 'reporting', label: 'Org Structure', icon: Network },
        ]
    },
]

// Section descriptions for contextual help
const sectionDescriptions: Record<string, { title: string; subtitle: string }> = {
    'overview': {
        title: 'Organization Overview',
        subtitle: 'Monitor real-time attendance and organization metrics'
    },
    'my-attendance': {
        title: 'My Attendance',
        subtitle: 'Track your personal attendance and submit requests'
    },
    'employees': {
        title: 'Employee Management',
        subtitle: 'Add, edit, and manage all employees in your organization'
    },
    'org-summary': {
        title: 'Organization Summary',
        subtitle: 'View attendance metrics for all employees across the organization'
    },
    'teams': {
        title: 'Team Management',
        subtitle: 'Organize your workforce into teams with attendance policies'
    },
    'job-titles': {
        title: 'Job Titles',
        subtitle: 'Define job titles and organizational hierarchy levels'
    },
    'attendance-policies': {
        title: 'Attendance Policies',
        subtitle: 'Configure working hours and attendance rules'
    },
    'exceptions': {
        title: 'Exception Days',
        subtitle: 'Manage holidays, off-days, and special dates'
    },
    'roles': {
        title: 'System Roles',
        subtitle: 'Define roles that control system access'
    },
    'assign-roles': {
        title: 'Role Assignments',
        subtitle: 'Assign system roles to employees'
    },
    'relationship-types': {
        title: 'Relationship Types',
        subtitle: 'Define types of reporting relationships'
    },
    'reporting': {
        title: 'Organization Structure',
        subtitle: 'Define who reports to whom in your organization'
    },
}

function AdminDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const [activeSection, setActiveSection] = useState('overview')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [expandedGroups, setExpandedGroups] = useState<string[]>(['dashboard'])

    // Find which group the active section belongs to
    useEffect(() => {
        for (const group of navigationGroups) {
            if (group.subItems.some(item => item.id === activeSection)) {
                if (!expandedGroups.includes(group.id)) {
                    setExpandedGroups(prev => [...prev, group.id])
                }
                break
            }
        }
    }, [activeSection])

    const toggleGroup = (groupId: string) => {
        setExpandedGroups(prev =>
            prev.includes(groupId)
                ? prev.filter(id => id !== groupId)
                : [...prev, groupId]
        )
    }

    const handleNavClick = (sectionId: string) => {
        setActiveSection(sectionId)
        setMobileMenuOpen(false)
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                <div className="text-center">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
                        <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-blue-600" />
                    </div>
                    <p className="text-gray-600 mt-4 font-medium">Loading Dashboard...</p>
                </div>
            </div>
        )
    }

    const currentSection = sectionDescriptions[activeSection]

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex">
            {/* Mobile Menu Overlay */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                "fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ease-in-out shadow-sm",
                sidebarCollapsed ? "w-[72px]" : "w-72",
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}>
                {/* Sidebar Header */}
                <div className={cn(
                    "flex items-center gap-3 p-4 border-b border-slate-100",
                    sidebarCollapsed && "justify-center"
                )}>
                    <div className="h-10 w-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-600/20">
                        <Settings className="h-5 w-5 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="overflow-hidden">
                            <h1 className="font-bold text-slate-900 truncate">Admin Panel</h1>
                            <p className="text-xs text-slate-500 truncate">HRMS Dashboard</p>
                        </div>
                    )}
                    {/* Mobile Close Button */}
                    <button
                        onClick={() => setMobileMenuOpen(false)}
                        className="lg:hidden ml-auto p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-slate-500" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                    {navigationGroups.map(group => {
                        const GroupIcon = group.icon
                        const isExpanded = expandedGroups.includes(group.id)
                        const hasActiveItem = group.subItems.some(item => item.id === activeSection)

                        return (
                            <div key={group.id} className="space-y-1">
                                {/* Group Header */}
                                <button
                                    onClick={() => {
                                        if (sidebarCollapsed) {
                                            // If collapsed, clicking expands and selects first item
                                            setSidebarCollapsed(false)
                                            setExpandedGroups([group.id])
                                            handleNavClick(group.subItems[0].id)
                                        } else {
                                            toggleGroup(group.id)
                                        }
                                    }}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                                        hasActiveItem
                                            ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700"
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                                        sidebarCollapsed && "justify-center px-2"
                                    )}
                                    title={sidebarCollapsed ? group.label : undefined}
                                >
                                    <div className={cn(
                                        "p-1.5 rounded-lg transition-colors",
                                        hasActiveItem ? "bg-blue-100" : "bg-slate-100"
                                    )}>
                                        <GroupIcon className={cn(
                                            "h-4 w-4",
                                            hasActiveItem ? "text-blue-600" : "text-slate-500"
                                        )} />
                                    </div>
                                    {!sidebarCollapsed && (
                                        <>
                                            <span className="flex-1 text-left">{group.label}</span>
                                            <ChevronDown className={cn(
                                                "h-4 w-4 text-slate-400 transition-transform duration-200",
                                                isExpanded && "rotate-180"
                                            )} />
                                        </>
                                    )}
                                </button>

                                {/* Sub Items */}
                                {!sidebarCollapsed && isExpanded && (
                                    <div className="ml-4 pl-4 border-l border-slate-200 space-y-1">
                                        {group.subItems.map(item => {
                                            const ItemIcon = item.icon
                                            const isActive = activeSection === item.id

                                            return (
                                                <button
                                                    key={item.id}
                                                    onClick={() => handleNavClick(item.id)}
                                                    className={cn(
                                                        "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                                                        isActive
                                                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                                    )}
                                                >
                                                    <ItemIcon className={cn(
                                                        "h-4 w-4",
                                                        isActive ? "text-white" : "text-slate-400"
                                                    )} />
                                                    <span>{item.label}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </nav>

                {/* Sidebar Footer */}
                <div className="border-t border-slate-100 p-3">
                    {/* User Profile Card */}
                    {!sidebarCollapsed && (
                        <div className="mb-3 p-3 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                                    {profile?.name?.charAt(0).toUpperCase() || 'A'}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-900 truncate">{profile?.name}</p>
                                    <p className="text-xs text-slate-500 truncate">Administrator</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Collapse Toggle (Desktop Only) */}
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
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
                <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
                    <div className="px-4 lg:px-6 py-4 flex items-center justify-between gap-4">
                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden p-2 -ml-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <Menu className="h-5 w-5 text-slate-600" />
                        </button>

                        {/* Page Title & Breadcrumb */}
                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-slate-900 truncate">
                                {currentSection?.title || 'Dashboard'}
                            </h2>
                            <p className="text-sm text-slate-500 hidden sm:block">
                                {currentSection?.subtitle}
                            </p>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 sm:gap-3">
                            <MissingEntryModal />
                            <Button onClick={signOut} variant="outline" size="sm" className="rounded-lg border-slate-200 hover:bg-slate-50">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span className="hidden sm:inline">Sign Out</span>
                                <span className="sm:hidden">Exit</span>
                            </Button>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-4 lg:p-6 overflow-auto">
                    {/* Quick Stats Bar - Show on Overview */}
                    {activeSection === 'overview' && (
                        <div className="mb-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Sparkles className="h-5 w-5 text-amber-500" />
                                <h3 className="font-semibold text-slate-700">
                                    Today, {new Date().toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        month: 'long',
                                        day: 'numeric',
                                    })}
                                </h3>
                            </div>
                            {/* Keep quick stats minimal here; org summary moved to Organization tab */}
                        </div>
                    )}

                    {/* Overview Tab */}
                    {activeSection === 'overview' && (
                        <div className="space-y-6">
                            {/* Live Activity Ticker */}
                            <ActivityTicker />
                            <TeamTable />
                        </div>
                    )}

                    {/* My Attendance Tab */}
                    {activeSection === 'my-attendance' && (
                        <div className="space-y-6">
                            {/* Today's Attendance - Full Width */}
                            <AttendanceWidget />

                            {/* Daily Summary (Worked/Required cards + Work Sessions) */}
                            <DailySummaryCard />

                            <Card className="border-slate-200 shadow-sm">
                                <CardHeader className="border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-lg">Attendance Details</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Tabs defaultValue="history" className="w-full">
                                        <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0">
                                            <TabsTrigger
                                                value="history"
                                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-6 py-3"
                                            >
                                                History
                                            </TabsTrigger>
                                            <TabsTrigger
                                                value="activity"
                                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-6 py-3"
                                            >
                                                Activity
                                            </TabsTrigger>
                                            <TabsTrigger
                                                value="my-requests"
                                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-6 py-3"
                                            >
                                                My Requests
                                            </TabsTrigger>
                                        </TabsList>

                                        <div className="p-4">
                                            <TabsContent value="history" className="mt-0">
                                                <AttendanceSummaryTable />
                                            </TabsContent>

                                            <TabsContent value="activity" className="mt-0">
                                                <RecentActivityList limit={10} />
                                            </TabsContent>

                                            <TabsContent value="my-requests" className="mt-0">
                                                <MyRequestsHistory />
                                            </TabsContent>
                                        </div>
                                    </Tabs>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Employees Tab */}
                    {activeSection === 'employees' && <EmployeeList />}

                    {/* Teams Tab */}
                    {/* Org Summary Tab */}
                    {activeSection === 'org-summary' && (
                        <div className="space-y-6">
                            <OrgSummaryCards />
                            <OrgSummaryTable />
                        </div>
                    )}

                    {/* Teams Tab */}
                    {activeSection === 'teams' && (
                        <div className="space-y-6">
                            <TeamManagement />
                        </div>
                    )}

                    {/* Job Titles Tab */}
                    {activeSection === 'job-titles' && <JobTitleManagement />}

                    {/* Policies Tab */}
                    {activeSection === 'attendance-policies' && <PolicyManagement />}

                    {/* Exception Days Tab */}
                    {activeSection === 'exceptions' && <ExceptionDaysManagement />}

                    {/* Roles Tab */}
                    {activeSection === 'roles' && <RoleManagement />}

                    {/* Assign Roles Tab */}
                    {activeSection === 'assign-roles' && <AssignRoleManagement />}

                    {/* Relationship Types Tab */}
                    {activeSection === 'relationship-types' && <RelationshipTypeManagement />}

                    {/* Reporting Structure Tab */}
                    {activeSection === 'reporting' && <ReportingStructureManagement />}
                </main>

                {/* Footer */}
                <footer className="border-t border-slate-200 bg-white/50 mt-auto">
                    <div className="px-4 lg:px-6 py-4">
                        <p className="text-center text-sm text-slate-500">
                            ARY Tech HRMS • Built for seamless workforce management
                        </p>
                    </div>
                </footer>
            </div>
        </div>
    )
}

export default function AdminDashboard() {
    return (
        <ProtectedRoute requiredRole="admin">
            <AdminDashboardContent />
        </ProtectedRoute>
    )
}
