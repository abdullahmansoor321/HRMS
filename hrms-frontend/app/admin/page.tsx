'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OrgSummaryCards } from '@/components/admin/OrgSummaryCards'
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
} from 'lucide-react'
import { useState } from 'react'

export default function AdminDashboard() {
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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                                <Settings className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">
                                    Admin Dashboard
                                </h1>
                                <p className="text-sm text-gray-600">
                                    Welcome back, {profile?.name}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-500">
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </span>
                            <Button onClick={signOut} variant="outline" size="sm">
                                <LogOut className="mr-2 h-4 w-4" />
                                Sign Out
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    {/* Navigation Tabs */}
                    <div className="bg-white rounded-lg shadow-sm border p-1">
                        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-1 bg-transparent h-auto">
                            <TabsTrigger
                                value="overview"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <LayoutDashboard className="h-4 w-4" />
                                <span className="hidden sm:inline">Overview</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="employees"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Users className="h-4 w-4" />
                                <span className="hidden sm:inline">Employees</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="departments"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Building2 className="h-4 w-4" />
                                <span className="hidden sm:inline">Departments</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="job-titles"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Briefcase className="h-4 w-4" />
                                <span className="hidden sm:inline">Job Titles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="policies"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <FileText className="h-4 w-4" />
                                <span className="hidden sm:inline">Policies</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="exceptions"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Calendar className="h-4 w-4" />
                                <span className="hidden sm:inline">Exception Days</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Secondary Navigation for Access Control */}
                    <div className="bg-white rounded-lg shadow-sm border p-1">
                        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 gap-1 bg-transparent h-auto">
                            <TabsTrigger
                                value="roles"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Shield className="h-4 w-4" />
                                <span className="hidden sm:inline">Roles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="assign-roles"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <UserCheck className="h-4 w-4" />
                                <span className="hidden sm:inline">Assign Roles</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="relationship-types"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <GitBranch className="h-4 w-4" />
                                <span className="hidden sm:inline">Relationship Types</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="reporting"
                                className="flex items-center gap-2 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
                            >
                                <Network className="h-4 w-4" />
                                <span className="hidden sm:inline">Org Structure</span>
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
                            <DepartmentTable />
                        </div>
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
