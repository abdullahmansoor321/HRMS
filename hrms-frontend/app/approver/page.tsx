'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { TeamList } from '@/components/attendance/TeamList'
import { PendingRequestsTable } from '@/components/attendance/PendingRequestsTable'
import { Button } from '@/components/ui/button'

export default function ApproverDashboard() {
    const { profile, signOut, isLoading: authLoading } = useAuth()
    const { team } = useApproverTeam()
    const { requests } = useApproverRequests()

    const pendingCount = requests?.filter(req => req.status === 'PENDING').length || 0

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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Approver Dashboard
                        </h1>
                        <p className="text-sm text-gray-600">Welcome, {profile?.name}</p>
                    </div>
                    <Button onClick={signOut} variant="outline">
                        Sign Out
                    </Button>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-sm font-medium text-gray-500">Team Members</h3>
                        <p className="mt-2 text-3xl font-semibold text-gray-900">{team?.length || 0}</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-sm font-medium text-gray-500">Pending Approvals</h3>
                        <p className="mt-2 text-3xl font-semibold text-gray-900">{pendingCount}</p>
                    </div>
                </div>

                {/* Dashboard Content */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <TeamList />
                    <PendingRequestsTable />
                </div>
            </main>
        </div>
    )
}
