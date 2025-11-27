'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'

export default function AdminDashboard() {
    const { profile, signOut, isLoading } = useAuth()

    if (isLoading) {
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
                            Admin Dashboard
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-sm font-medium text-gray-500">Total Employees</h3>
                        <p className="mt-2 text-3xl font-semibold text-gray-900">--</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-sm font-medium text-gray-500">Active Policies</h3>
                        <p className="mt-2 text-3xl font-semibold text-gray-900">--</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-sm font-medium text-gray-500">Departments</h3>
                        <p className="mt-2 text-3xl font-semibold text-gray-900">--</p>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        Admin Features
                    </h2>
                    <div className="space-y-2 text-gray-600">
                        <p>✓ Manage attendance policies (Coming soon)</p>
                        <p>✓ Assign approvers (Coming soon)</p>
                        <p>✓ Organization-wide summary (Coming soon)</p>
                        <p>✓ Department management (Coming soon)</p>
                    </div>
                </div>
            </main>
        </div>
    )
}
