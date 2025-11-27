'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function DashboardPage() {
    const { profile, isLoading, isAdmin, isApprover, isEmployee } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!isLoading && profile) {
            // Redirect based on highest role
            if (isAdmin) {
                router.replace('/admin')
            } else if (isApprover) {
                router.replace('/approver')
            } else if (isEmployee) {
                router.replace('/employee')
            } else {
                // Fallback - if no specific role detected, go to employee
                router.replace('/employee')
            }
        }
    }, [isLoading, profile, isAdmin, isApprover, isEmployee, router])

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading your dashboard...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Welcome, {profile?.name}
                </h1>
                <p className="text-gray-600">Redirecting to your dashboard...</p>
            </div>
        </div>
    )
}
