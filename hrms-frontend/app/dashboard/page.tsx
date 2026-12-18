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
                router.replace('/organization/live')
            } else if (isApprover) {
                router.replace('/team/requests')
            } else if (isEmployee) {
                router.replace('/attendance/today')
            } else {
                // Fallback - if no specific role detected, go to employee
                router.replace('/attendance/today')
            }
        }
    }, [isLoading, profile, isAdmin, isApprover, isEmployee, router])

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading your dashboard...</p>
                </div>
            </div>
        )
    }

    // Show message when user is authenticated but has no employee profile
    if (noEmployeeProfile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <Card className="max-w-md w-full">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-4">
                            <AlertTriangle className="w-8 h-8 text-amber-400" />
                        </div>
                        <CardTitle className="text-xl">No Employee Profile Found</CardTitle>
                        <CardDescription>
                            Your account ({user?.email}) is not linked to an employee profile in the system.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground text-center">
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
                <h1 className="text-2xl font-bold text-foreground mb-2">
                    Welcome, {profile?.name}
                </h1>
                <p className="text-muted-foreground">Redirecting to your dashboard...</p>
            </div>
        </div>
    )
}
