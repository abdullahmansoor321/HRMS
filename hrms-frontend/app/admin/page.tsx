'use client'

import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OrgSummaryCards } from '@/components/admin/OrgSummaryCards'
import { OrgSummaryTable } from '@/components/admin/OrgSummaryTable'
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
} from 'lucide-react'
import { useState } from 'react'

// Navigation items configuration
const mainNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'my-attendance', label: 'My Attendance', icon: Clock },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'teams', label: 'Teams', icon: Building2 },
    { id: 'job-titles', label: 'Job Titles', icon: Briefcase },
    { id: 'policies', label: 'Policies', icon: FileText },
    { id: 'exceptions', label: 'Exception Days', icon: Calendar },
]

const accessControlItems = [
    { id: 'roles', label: 'Roles', icon: Shield },
    { id: 'assign-roles', label: 'Assign Roles', icon: UserCheck },
    { id: 'relationship-types', label: 'Relationship Types', icon: GitBranch },
    { id: 'reporting', label: 'Org Structure', icon: Network },
]

function AdminDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const [activeTab, setActiveTab] = useState('overview')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        )
    }

    const handleNavClick = (id: string) => {
        setActiveTab(id)
        setMobileMenuOpen(false)
    }

    const NavItem = ({ item, collapsed }: { item: typeof mainNavItems[0], collapsed: boolean }) => {
        const Icon = item.icon
        const isActive = activeTab === item.id
        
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
                {!collapsed && <span>{item.label}</span>}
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
                    <div className="h-10 w-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Settings className="h-6 w-6 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="overflow-hidden">
                            <h1 className="font-bold text-gray-900 truncate">Admin Panel</h1>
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

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-6">
                    {/* Main Navigation */}
                    <div className="space-y-1">
                        {!sidebarCollapsed && (
                            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                Main
                            </p>
                        )}
                        {mainNavItems.map(item => (
                            <NavItem key={item.id} item={item} collapsed={sidebarCollapsed} />
                        ))}
                    </div>

                    {/* Divider */}
                    <div className="border-t" />

                    {/* Access Control */}
                    <div className="space-y-1">
                        {!sidebarCollapsed && (
                            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                Access Control
                            </p>
                        )}
                        {accessControlItems.map(item => (
                            <NavItem key={item.id} item={item} collapsed={sidebarCollapsed} />
                        ))}
                    </div>
                </nav>

                {/* Sidebar Footer */}
                <div className="border-t p-3">
                    {/* Collapse Toggle (Desktop Only) */}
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
                                Welcome back, {profile?.name}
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
                    {/* Overview Tab */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                                    Today&apos;s Overview
                                </h2>
                                <OrgSummaryCards />
                            </div>
                            <OrgSummaryTable />
                            <TeamTable />
                        </div>
                    )}

                    {/* My Attendance Tab */}
                    {activeTab === 'my-attendance' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-1">
                                    <AttendanceWidget />
                                </div>
                                <div className="lg:col-span-2">
                                    <DailySummaryCard />
                                </div>
                            </div>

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

                    {/* Employees Tab */}
                    {activeTab === 'employees' && <EmployeeList />}

                    {/* Teams Tab */}
                    {activeTab === 'teams' && <TeamManagement />}

                    {/* Job Titles Tab */}
                    {activeTab === 'job-titles' && <JobTitleManagement />}

                    {/* Policies Tab */}
                    {activeTab === 'policies' && <PolicyManagement />}

                    {/* Exception Days Tab */}
                    {activeTab === 'exceptions' && <ExceptionDaysManagement />}

                    {/* Roles Tab */}
                    {activeTab === 'roles' && <RoleManagement />}

                    {/* Assign Roles Tab */}
                    {activeTab === 'assign-roles' && <AssignRoleManagement />}

                    {/* Relationship Types Tab */}
                    {activeTab === 'relationship-types' && <RelationshipTypeManagement />}

                    {/* Reporting Structure Tab */}
                    {activeTab === 'reporting' && <ReportingStructureManagement />}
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

export default function AdminDashboard() {
    return (
        <ProtectedRoute requiredRole="admin">
            <AdminDashboardContent />
        </ProtectedRoute>
    )
}
