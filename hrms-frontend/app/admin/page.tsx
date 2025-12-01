'use client'

import { useAuth } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OrgSummaryCards } from '@/components/admin/OrgSummaryCards'
import { OrgSummaryTable } from '@/components/admin/OrgSummaryTable'
import { DepartmentTable } from '@/components/admin/DepartmentTable'
import { EmployeeList } from '@/components/admin/EmployeeList'
import { DepartmentManagement } from '@/components/admin/DepartmentManagement'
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
} from 'lucide-react'
import { useState } from 'react'

function AdminDashboardContent() {
    const { profile, signOut, isLoading } = useAuth()
    const [activeTab, setActiveTab] = useState('overview')

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 md:py-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between gap-3 sm:gap-4">
                        <div className="flex items-center gap-3 md:gap-4">
                            <div className="h-9 w-9 md:h-10 md:w-10 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Settings className="h-5 w-5 md:h-6 md:w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg md:text-xl font-bold text-gray-900">
                                    Admin Dashboard
                                </h1>
                                <p className="text-xs md:text-sm text-gray-600">
                                    Welcome back, {profile?.name}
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
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    {/* Navigation Tabs */}
                    <div className="bg-white rounded-lg shadow-sm border p-1 overflow-x-auto">
                        <TabsList className="inline-flex w-full min-w-max lg:grid lg:grid-cols-7 gap-1 bg-transparent h-auto">
                            <TabsTrigger
                                value="overview"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <LayoutDashboard className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Overview</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="my-attendance"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden xs:inline">My </span><span>Attendance</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="employees"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Employees</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="departments"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Building2 className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Departments</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="job-titles"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Briefcase className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Job </span><span>Titles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="policies"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Policies</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="exceptions"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Exception </span><span>Days</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Secondary Navigation for Access Control */}
                    <div className="bg-white rounded-lg shadow-sm border p-1 overflow-x-auto">
                        <TabsList className="inline-flex w-full min-w-max md:grid md:grid-cols-4 gap-1 bg-transparent h-auto">
                            <TabsTrigger
                                value="roles"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Roles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="assign-roles"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <UserCheck className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span>Assign Roles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="relationship-types"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <GitBranch className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Relationship </span><span>Types</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="reporting"
                                className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 whitespace-nowrap"
                            >
                                <Network className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Org </span><span>Structure</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Tab Contents */}

                    {/* Overview Tab */}
                    <TabsContent value="overview" className="space-y-6">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">
                                Today's Overview
                            </h2>
                            <OrgSummaryCards />
                        </div>

                        <div>
                            <OrgSummaryTable />
                        </div>

                        <div>
                            <DepartmentTable />
                        </div>
                    </TabsContent>

                    {/* My Attendance Tab - Admin's personal attendance */}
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

                        {/* Attendance History & My Requests Sub-tabs */}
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
                    </TabsContent>

                    {/* Employees Tab */}
                    <TabsContent value="employees">
                        <EmployeeList />
                    </TabsContent>

                    {/* Departments Tab */}
                    <TabsContent value="departments">
                        <DepartmentManagement />
                    </TabsContent>

                    {/* Job Titles Tab */}
                    <TabsContent value="job-titles">
                        <JobTitleManagement />
                    </TabsContent>

                    {/* Policies Tab */}
                    <TabsContent value="policies">
                        <PolicyManagement />
                    </TabsContent>

                    {/* Exception Days Tab */}
                    <TabsContent value="exceptions">
                        <ExceptionDaysManagement />
                    </TabsContent>

                    {/* Roles Tab - NEW */}
                    <TabsContent value="roles">
                        <RoleManagement />
                    </TabsContent>

                    {/* Assign Roles Tab */}
                    <TabsContent value="assign-roles">
                        <AssignRoleManagement />
                    </TabsContent>

                    {/* Relationship Types Tab - NEW */}
                    <TabsContent value="relationship-types">
                        <RelationshipTypeManagement />
                    </TabsContent>

                    {/* Reporting Structure Tab */}
                    <TabsContent value="reporting">
                        <ReportingStructureManagement />
                    </TabsContent>
                </Tabs>
            </main>

            {/* Footer */}
            <footer className="border-t bg-white mt-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <p className="text-center text-sm text-gray-500">
                        ARY Tech HRMS - Attendance Management System
                    </p>
                </div>
            </footer>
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
