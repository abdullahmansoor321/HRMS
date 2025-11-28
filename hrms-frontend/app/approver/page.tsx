'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { TeamSummaryTable } from '@/components/approver/TeamSummaryTable'
import { PendingRequestsTable } from '@/components/attendance/PendingRequestsTable'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function ApproverDashboard() {
    const { profile, signOut, isLoading: authLoading } = useAuth()
    const { team } = useApproverTeam()
    const { requests } = useApproverRequests()
    const [activeTab, setActiveTab] = useState('team')

    const pendingCount = requests?.filter(req => req.status === 'PENDING').length || 0
    const teamCount = team?.length || 0

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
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
            <header className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                Approver Dashboard
                            </h1>
                            <p className="text-sm text-gray-600">
                                Welcome, {profile?.name} • Line Manager
                            </p>
                        </div>
                        <Button onClick={signOut} variant="outline">
                            Sign Out
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Overview Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">Team Members</p>
                                    <p className="text-2xl font-bold text-gray-900">{teamCount}</p>
                                </div>
                                <div className="p-3 bg-indigo-100 rounded-full">
                                    <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">Pending Approvals</p>
                                    <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
                                </div>
                                <div className={`p-3 rounded-full ${pendingCount > 0 ? 'bg-yellow-100' : 'bg-green-100'}`}>
                                    <svg className={`w-6 h-6 ${pendingCount > 0 ? 'text-yellow-600' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                            </div>
                            {pendingCount > 0 && (
                                <Badge variant="outline" className="mt-2 bg-yellow-50 text-yellow-700 border-yellow-200">
                                    Requires attention
                                </Badge>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Tabs for Team Summary and Pending Requests */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <TabsList className="bg-white border shadow-sm">
                        <TabsTrigger value="team">
                            Team Summary
                        </TabsTrigger>
                        <TabsTrigger value="requests" className="relative">
                            Pending Requests
                            {pendingCount > 0 && (
                                <Badge 
                                    variant="destructive" 
                                    className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                                >
                                    {pendingCount}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    {/* Team Summary Tab */}
                    <TabsContent value="team" className="space-y-6">
                        <TeamSummaryTable />
                    </TabsContent>

                    {/* Pending Requests Tab */}
                    <TabsContent value="requests" className="space-y-6">
                        <PendingRequestsTable />
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    )
}
