'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { MissingEntryModal } from '@/components/attendance/MissingEntryModal'
import { SelfDashboard, TabDescriptionBanner, selfDashboardTabDescriptions, adminApproverTabDescriptions, type SelfDashboardTab } from '@/components/dashboard'
import { useMyRequests } from '@/hooks/useMyRequests'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
    Clock,
    History,
    FileText,
    LogOut,
    User,
    ChevronLeft,
    ChevronRight,
    Menu,
    X,
    Building2,
    Briefcase,
} from 'lucide-react'

// Navigation items
const navItems = [
    { id: 'my-attendance' as SelfDashboardTab, label: 'My Attendance', icon: Clock },
    { id: 'my-history' as SelfDashboardTab, label: 'My History', icon: History },
    { id: 'my-requests' as SelfDashboardTab, label: 'My Requests', icon: FileText },
]

// Section mapping to shared descriptions
const getSectionInfo = (section: string) => {
    return selfDashboardTabDescriptions[section] || adminApproverTabDescriptions[section]
}

function EmployeeDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const { requests } = useMyRequests()
    const [activeTab, setActiveTab] = useState<SelfDashboardTab>('my-attendance')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [lastSeenTime, setLastSeenTime] = useState<string | null>(null)

    // Load last seen time from localStorage on mount
    useEffect(() => {
        const stored = localStorage.getItem('hrms_requests_last_seen')
        setLastSeenTime(stored)
    }, [])

    // Count recently reviewed requests (approved/rejected after last seen)
    const recentlyReviewedCount = requests?.filter(r => {
        if (r.status === 'PENDING') return false
        if (!r.reviewed_at) return false
        if (!lastSeenTime) return true // If never seen, all reviewed are "new"
        return new Date(r.reviewed_at) > new Date(lastSeenTime)
    }).length || 0

    // Mark requests as seen when viewing the requests tab
    useEffect(() => {
        if (activeTab === 'my-requests' && recentlyReviewedCount > 0) {
            const now = new Date().toISOString()
            localStorage.setItem('hrms_requests_last_seen', now)
            setLastSeenTime(now)
        }
    }, [activeTab, recentlyReviewedCount])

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

    const handleNavClick = (id: SelfDashboardTab) => {
        setActiveTab(id)
        setMobileMenuOpen(false)
    }

    const NavItem = ({ item, collapsed }: { item: typeof navItems[0], collapsed: boolean }) => {
        const Icon = item.icon
        const isActive = activeTab === item.id
        const isRequests = item.id === 'my-requests'
        const showBadge = isRequests && recentlyReviewedCount > 0

        return (
            <button
                onClick={() => handleNavClick(item.id)}
                className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative",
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
                        {showBadge && (
                            <Badge variant="destructive" className="h-5 px-1.5 text-xs animate-pulse">
                                {recentlyReviewedCount}
                            </Badge>
                        )}
                    </>
                )}
                {collapsed && showBadge && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center animate-pulse">
                        {recentlyReviewedCount}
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
                        <User className="h-6 w-6 text-white" />
                    </div>
                    {!sidebarCollapsed && (
                        <div className="overflow-hidden">
                            <h1 className="font-bold text-gray-900 truncate">My Dashboard</h1>
                            <p className="text-xs text-gray-500 truncate">HRMS Portal</p>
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
                                    {profile?.JobTitles?.title_name && (
                                        <div className="flex items-center gap-1 text-xs text-gray-500">
                                            <Briefcase className="h-3 w-3" />
                                            <span className="truncate">{profile.JobTitles.title_name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                    {navItems.map(item => (
                        <NavItem key={item.id} item={item} collapsed={sidebarCollapsed} />
                    ))}
                </nav>

                {/* Sidebar Footer */}
                <div className="border-t p-3 space-y-2">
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

                        {/* Page Title & Date */}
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
                    <TabDescriptionBanner tabInfo={getSectionInfo(activeTab)} />

                    {/* Shared Self Dashboard Component */}
                    <SelfDashboard activeTab={activeTab} />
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

export default function EmployeeDashboard() {
    return (
        <ProtectedRoute requiredRole="employee">
            <EmployeeDashboardContent />
        </ProtectedRoute>
    )
}
