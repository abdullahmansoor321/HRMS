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
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { MyRequestsHistory } from '@/components/attendance/MyRequestsHistory'
import { MyMonthlyStats } from '@/components/attendance/MyMonthlyStats'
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
    History,
    ClipboardList,
    Check,
    Calendar as CalendarIcon,
    AlertTriangle,
    LogIn,
    LogOut as LogOutIcon,
    Ban,
} from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import { usePendingRequests, type PendingRequest } from '@/hooks/usePendingRequests'
import { toast } from 'sonner'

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
            // 'my-activity' removed
            { id: 'my-requests', label: 'My Requests', icon: FileText },
            { id: 'overview', label: 'Team Overview', icon: LayoutDashboard },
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
    'my-history': {
        title: 'My Attendance History',
        subtitle: 'View your complete attendance records over time'
    },
    // 'my-activity' section description removed
    'my-requests': {
        title: 'My Requests',
        subtitle: 'Track your missing entry requests and their status'
    },
    'pending-requests': {
        title: 'Pending Requests',
        subtitle: 'Review and process missing entry requests from employees across the org.'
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
    const [activeSection, setActiveSection] = useState('my-attendance')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [expandedGroups, setExpandedGroups] = useState<string[]>(['dashboard'])

    // Pending requests for admins
    const isAdmin = profile?.roles?.includes('Admin') ?? false
    const { 
        requests: pendingRequests, 
        isLoading: pendingLoading, 
        error: pendingError, 
        approveRequestSilent, 
        rejectRequestSilent, 
        refetch: refetchPending 
    } = usePendingRequests({ enabled: isAdmin })

    // Processing state for session approval
    const [processingSession, setProcessingSession] = useState<string | null>(null)

    // Group pending requests into sessions (by employee + date)
    // A session is a pair of CHECK_IN + CHECK_OUT for the same employee on the same date
    const sessions = useMemo(() => {
        if (!pendingRequests || pendingRequests.length === 0) return []

        // Group by employee_id + date_of_entry
        const grouped = new Map<string, PendingRequest[]>()
        
        for (const req of pendingRequests) {
            const key = `${req.employee_id}_${req.date_of_entry}`
            const existing = grouped.get(key) || []
            existing.push(req)
            grouped.set(key, existing)
        }

        // Convert to session objects
        const sessionList: Array<{
            key: string
            employee: PendingRequest['employee']
            employee_id: number
            date: string
            checkIn?: PendingRequest
            checkOut?: PendingRequest
            isComplete: boolean  // Has both CHECK_IN and CHECK_OUT
            canApproveCheckIn: boolean
            canApproveCheckOut: boolean
        }> = []

        grouped.forEach((requests, key) => {
            const checkIn = requests.find(r => r.entry_type === 'CHECK_IN')
            const checkOut = requests.find(r => r.entry_type === 'CHECK_OUT')
            
            // Sort by proposed_time to determine order
            const sorted = [...requests].sort((a, b) => 
                a.proposed_time.localeCompare(b.proposed_time)
            )

            sessionList.push({
                key,
                employee: sorted[0].employee,
                employee_id: sorted[0].employee_id,
                date: sorted[0].date_of_entry,
                checkIn,
                checkOut,
                isComplete: !!(checkIn && checkOut),
                // CHECK_IN can always be approved if present
                canApproveCheckIn: !!checkIn,
                // CHECK_OUT can only be approved if there's no pending CHECK_IN (already approved or standalone)
                canApproveCheckOut: !!checkOut && !checkIn,
            })
        })

        // Sort sessions by date (newest first)
        return sessionList.sort((a, b) => b.date.localeCompare(a.date))
    }, [pendingRequests])

    // Handle session approval (approve CHECK_IN first, wait for it to create AttendanceEvent, then approve CHECK_OUT)
    const handleApproveSession = async (session: typeof sessions[0]) => {
        if (!session.checkIn && !session.checkOut) return

        setProcessingSession(session.key)
        
        try {
            // If we have a complete session (both CHECK_IN and CHECK_OUT), approve CHECK_IN first
            // The backend will create an AttendanceEvent for CHECK_IN, then CHECK_OUT can be approved
            if (session.checkIn && session.checkOut) {
                // Step 1: Approve CHECK_IN (this creates an AttendanceEvent)
                await new Promise<void>((resolve, reject) => {
                    approveRequestSilent.mutate(session.checkIn!.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err) => reject(err),
                    })
                })

                // Step 2: Wait for backend to fully process and create the AttendanceEvent
                // This ensures the CHECK_IN event exists before we approve CHECK_OUT
                await new Promise(r => setTimeout(r, 1000))
                
                // Step 3: Approve CHECK_OUT (backend will find the CHECK_IN event we just created)
                await new Promise<void>((resolve, reject) => {
                    approveRequestSilent.mutate(session.checkOut!.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err) => reject(err),
                    })
                })

                toast.success('Session approved', {
                    description: 'Both check-in and check-out have been approved'
                })
            } else if (session.checkIn) {
                // Only CHECK_IN - approve it directly
                await new Promise<void>((resolve, reject) => {
                    approveRequestSilent.mutate(session.checkIn!.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err) => reject(err),
                    })
                })
                toast.success('Check-in approved', {
                    description: 'The check-in entry has been created'
                })
            } else if (session.checkOut) {
                // Only CHECK_OUT - approve it directly (requires existing CHECK_IN in AttendanceEvents)
                await new Promise<void>((resolve, reject) => {
                    approveRequestSilent.mutate(session.checkOut!.request_id, {
                        onSuccess: () => resolve(),
                        onError: (err) => reject(err),
                    })
                })
                toast.success('Check-out approved', {
                    description: 'The check-out entry has been created'
                })
            }
        } catch (err: any) {
            toast.error('Failed to approve session', {
                description: err?.message || 'An error occurred during approval'
            })
        } finally {
            setProcessingSession(null)
            refetchPending()
        }
    }

    // Handle session rejection (reject both CHECK_IN and CHECK_OUT)
    const handleRejectSession = async (session: typeof sessions[0]) => {
        if (!session.checkIn && !session.checkOut) return

        setProcessingSession(session.key)
        
        try {
            // Reject both requests to prevent orphans
            const rejectPromises: Promise<void>[] = []
            
            if (session.checkIn) {
                rejectPromises.push(
                    new Promise<void>((resolve, reject) => {
                        rejectRequestSilent.mutate(session.checkIn!.request_id, {
                            onSuccess: () => resolve(),
                            onError: (err) => reject(err),
                        })
                    })
                )
            }
            
            if (session.checkOut) {
                rejectPromises.push(
                    new Promise<void>((resolve, reject) => {
                        rejectRequestSilent.mutate(session.checkOut!.request_id, {
                            onSuccess: () => resolve(),
                            onError: (err) => reject(err),
                        })
                    })
                )
            }

            await Promise.all(rejectPromises)

            toast.success('Session rejected', {
                description: session.isComplete 
                    ? 'Both check-in and check-out have been rejected'
                    : session.checkIn ? 'Check-in has been rejected' : 'Check-out has been rejected'
            })
        } catch (err: any) {
            toast.error('Failed to reject session', {
                description: err?.message || 'An error occurred during rejection'
            })
        } finally {
            setProcessingSession(null)
            refetchPending()
        }
    }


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

                            {/* Monthly Stats Overview */}
                            <MyMonthlyStats />


                        </div>
                    )}

                    {/* My History Tab */}
                    {activeSection === 'my-history' && (
                        <div className="space-y-4">
                            <AttendanceSummaryTable />
                        </div>
                    )}

                    {/* 'My Activity' removed */}

                    {/* My Requests Tab */}
                    {activeSection === 'my-requests' && (
                        <div className="space-y-4">
                            <MyRequestsHistory />
                        </div>
                    )}

                    {/* ===== PENDING REQUESTS (ADMIN) ===== */}
                    {activeSection === 'pending-requests' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ClipboardList className="h-5 w-5 text-orange-600" />
                                    <h3 className="text-lg font-semibold text-gray-900">Pending Sessions</h3>
                                    {sessions && sessions.length > 0 && (
                                        <span className="ml-2 inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                                            {sessions.length} session{sessions.length !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <Card className="shadow-sm">
                                <CardContent className="p-0">
                                    {pendingLoading ? (
                                        <div className="p-6 space-y-3">
                                            <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
                                            <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
                                        </div>
                                    ) : pendingError ? (
                                        <div className="p-6">
                                            <div className="rounded-md bg-yellow-50 border border-yellow-100 p-4">
                                                <p className="font-medium text-yellow-800">Unable to load pending requests</p>
                                                <p className="text-sm text-yellow-700 mt-2">{(pendingError as any)?.message || 'Permission denied or session missing. Please verify you are signed in as an Admin.'}</p>
                                                <p className="text-xs text-slate-500 mt-2">Signed in roles: {profile?.roles?.join(', ') || 'None'}</p>
                                                <div className="mt-3">
                                                    <Button size="sm" onClick={() => refetchPending()}>Retry</Button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (!sessions || sessions.length === 0) ? (
                                        <div className="p-12 text-center">
                                            <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Check className="h-8 w-8 text-green-600" />
                                            </div>
                                            <p className="text-lg font-medium text-gray-900">All caught up!</p>
                                            <p className="text-sm text-gray-500 mt-1">No pending sessions to review</p>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-gray-100">
                                            {sessions.map((session) => {
                                                const isProcessing = processingSession === session.key
                                                
                                                return (
                                                    <div 
                                                        key={session.key} 
                                                        className={cn(
                                                            "p-4 transition-colors",
                                                            isProcessing ? "bg-blue-50" : "hover:bg-orange-50/50"
                                                        )}
                                                    >
                                                        {/* Session Header */}
                                                        <div className="flex items-center justify-between mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                                                                    {session.employee?.name?.charAt(0).toUpperCase() || '?'}
                                                                </div>
                                                                <div>
                                                                    <div className="font-semibold text-gray-900">{session.employee?.name || 'Unknown'}</div>
                                                                    <div className="text-sm text-gray-500 flex items-center gap-2">
                                                                        <CalendarIcon className="h-3.5 w-3.5" />
                                                                        {new Date(session.date).toLocaleDateString('en-US', { 
                                                                            weekday: 'short', 
                                                                            month: 'short', 
                                                                            day: 'numeric' 
                                                                        })}
                                                                        {session.isComplete && (
                                                                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                                                                                Full Session
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            
                                                            {/* Session Actions */}
                                                            <div className="flex items-center gap-2">
                                                                <Button 
                                                                    size="sm" 
                                                                    className="bg-green-600 hover:bg-green-700"
                                                                    disabled={isProcessing}
                                                                    onClick={() => handleApproveSession(session)}
                                                                >
                                                                    {isProcessing ? (
                                                                        <Clock className="h-4 w-4 mr-1 animate-spin" />
                                                                    ) : (
                                                                        <Check className="h-4 w-4 mr-1" />
                                                                    )}
                                                                    Approve {session.isComplete ? 'Session' : ''}
                                                                </Button>
                                                                <Button 
                                                                    size="sm" 
                                                                    variant="destructive"
                                                                    disabled={isProcessing}
                                                                    onClick={() => handleRejectSession(session)}
                                                                >
                                                                    <Ban className="h-4 w-4 mr-1" />
                                                                    Reject {session.isComplete ? 'Session' : ''}
                                                                </Button>
                                                            </div>
                                                        </div>

                                                        {/* Session Details */}
                                                        <div className="ml-13 pl-0 lg:pl-13 grid grid-cols-1 lg:grid-cols-2 gap-3">
                                                            {/* Check-In Card */}
                                                            {session.checkIn ? (
                                                                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                                                                    <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                                                                        <LogIn className="h-4 w-4 text-green-600" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="text-sm font-medium text-green-800">Check In</div>
                                                                        <div className="text-lg font-bold text-green-700">
                                                                            {new Date(session.checkIn.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">Pending</div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 opacity-50">
                                                                    <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                                                                        <LogIn className="h-4 w-4 text-gray-400" />
                                                                    </div>
                                                                    <div className="flex-1">
                                                                        <div className="text-sm font-medium text-gray-500">Check In</div>
                                                                        <div className="text-sm text-gray-400">Not requested / Already approved</div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Check-Out Card */}
                                                            {session.checkOut ? (
                                                                <div className={cn(
                                                                    "flex items-center gap-3 p-3 rounded-lg border",
                                                                    session.checkIn 
                                                                        ? "bg-amber-50 border-amber-100" 
                                                                        : "bg-red-50 border-red-100"
                                                                )}>
                                                                    <div className={cn(
                                                                        "h-8 w-8 rounded-full flex items-center justify-center",
                                                                        session.checkIn ? "bg-amber-100" : "bg-red-100"
                                                                    )}>
                                                                        <LogOutIcon className={cn(
                                                                            "h-4 w-4",
                                                                            session.checkIn ? "text-amber-600" : "text-red-600"
                                                                        )} />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className={cn(
                                                                            "text-sm font-medium",
                                                                            session.checkIn ? "text-amber-800" : "text-red-800"
                                                                        )}>Check Out</div>
                                                                        <div className={cn(
                                                                            "text-lg font-bold",
                                                                            session.checkIn ? "text-amber-700" : "text-red-700"
                                                                        )}>
                                                                            {new Date(session.checkOut.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                        </div>
                                                                    </div>
                                                                    {session.checkIn ? (
                                                                        <div className="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded flex items-center gap-1">
                                                                            <Clock className="h-3 w-3" />
                                                                            Waiting
                                                                        </div>
                                                                    ) : (
                                                                        <div className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">Pending</div>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 opacity-50">
                                                                    <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                                                                        <LogOutIcon className="h-4 w-4 text-gray-400" />
                                                                    </div>
                                                                    <div className="flex-1">
                                                                        <div className="text-sm font-medium text-gray-500">Check Out</div>
                                                                        <div className="text-sm text-gray-400">Not requested / Already approved</div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Reason */}
                                                        {(session.checkIn?.reason || session.checkOut?.reason) && (
                                                            <div className="mt-3 ml-13 pl-0 lg:pl-13">
                                                                <div className="text-xs text-gray-500 mb-1">Reason:</div>
                                                                <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 border border-gray-100 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                                                                    {session.checkIn?.reason || session.checkOut?.reason}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Warning for incomplete sessions */}
                                                        {session.checkOut && !session.checkIn && (
                                                            <div className="mt-3 ml-13 pl-0 lg:pl-13">
                                                                <div className="flex items-center gap-2 text-amber-700 bg-amber-50 rounded p-2 border border-amber-100">
                                                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                                                    <span className="text-xs">
                                                                        Standalone check-out request. Ensure a check-in exists before approving.
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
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
