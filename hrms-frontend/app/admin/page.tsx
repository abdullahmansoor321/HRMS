'use client'

import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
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
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { ActivityTicker } from '@/components/admin/ActivityTicker'
import { SelfDashboard, PendingRequestsSection, TabDescriptionBanner, selfDashboardTabDescriptions, adminApproverTabDescriptions, type SelfDashboardTab } from '@/components/dashboard'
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
    Home,
    Layers,
    History,
    ClipboardList,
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
            { id: 'my-attendance', label: 'My Attendance', icon: Clock },
            { id: 'my-history', label: 'My History', icon: History },
            { id: 'my-requests', label: 'My Requests', icon: FileText },
            { id: 'overview', label: 'Live Feed', icon: LayoutDashboard },
            { id: 'pending-requests', label: 'Pending Requests', icon: ClipboardList },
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

// Section mapping to shared descriptions
const getSectionInfo = (section: string) => {
    return selfDashboardTabDescriptions[section] || adminApproverTabDescriptions[section]
}

// Self-dashboard tab IDs
const selfDashboardTabs: SelfDashboardTab[] = ['my-attendance', 'my-history', 'my-requests']

function AdminDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const [activeSection, setActiveSection] = useState('my-attendance')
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

    const currentSection = getSectionInfo(activeSection)
    const isSelfDashboardTab = selfDashboardTabs.includes(activeSection as SelfDashboardTab)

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
                                            <ChevronRight className={cn(
                                                "h-4 w-4 text-slate-400 transition-transform duration-200",
                                                isExpanded && "rotate-90"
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
                                {currentSection?.description || 'Monitor and manage organization metrics'}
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
                    {/* Tab Description Banner (shared component) */}
                    <TabDescriptionBanner tabInfo={currentSection} />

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
                        </div>
                    )}

                    {/* Overview Tab */}
                    {activeSection === 'overview' && (
                        <div className="space-y-6">
                            <ActivityTicker />
                            <TeamTable />
                        </div>
                    )}

                    {/* Self Dashboard Tabs (using shared component) */}
                    {isSelfDashboardTab && (
                        <SelfDashboard activeTab={activeSection as SelfDashboardTab} />
                    )}

                    {/* Pending Requests (using shared component) */}
                    {activeSection === 'pending-requests' && (
                        <PendingRequestsSection useAdminDataSource={true} />
                    )}

                    {/* Employees Tab */}
                    {activeSection === 'employees' && <EmployeeList />}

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
