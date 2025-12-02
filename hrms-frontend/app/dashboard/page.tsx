'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, LogOut } from 'lucide-react'

export default function DashboardPage() {
    const { profile, isLoading, isAdmin, isApprover, isEmployee, noEmployeeProfile, signOut, user } = useAuth()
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
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading your dashboard...</p>
                </div>
            </div>
        )
    }

    // Show message when user is authenticated but has no employee profile
    if (noEmployeeProfile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <Card className="max-w-md w-full">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                            <AlertTriangle className="w-8 h-8 text-yellow-600" />
                        </div>
                        <CardTitle className="text-xl">No Employee Profile Found</CardTitle>
                        <CardDescription>
                            Your account ({user?.email}) is not linked to an employee profile in the system.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-gray-600 text-center">
                            Please contact your administrator to create an employee profile for your account.
                        </p>
                        <Button 
                            variant="outline" 
                            className="w-full"
                            onClick={() => signOut()}
                        >
                            <LogOut className="w-4 h-4 mr-2" />
                            Sign Out
                        </Button>
                    </CardContent>
                </Card>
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
