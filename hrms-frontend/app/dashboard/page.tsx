'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, LogOut } from 'lucide-react'
import { CohesanceLogo } from '@/components/brand/CohesanceLogo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'

export default function DashboardPage() {
    const { profile, isLoading, noEmployeeProfile, signOut, user } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!isLoading && profile) {
            router.replace('/home')
        }
    }, [isLoading, profile, router])

    if (isLoading) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6">
                <CohesanceLogo size="lg" />
                <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <span>Loading your workspace…</span>
                </div>
            </div>
        )
    }

    if (noEmployeeProfile) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background p-4">
                <Card className="w-full max-w-md border-border bg-card">
                    <CardHeader className="text-center">
                        <div className="mx-auto mb-3 flex justify-center">
                            <CohesanceLogo size="md" />
                        </div>
                        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-attendance-warning-surface">
                            <AlertTriangle className="size-7 text-attendance-warning" />
                        </div>
                        <CardTitle className="font-display text-xl">No Employee Profile Found</CardTitle>
                        <CardDescription>
                            Your account ({user?.email}) is not linked to an employee profile in Cohesance.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-center text-sm text-muted-foreground">
                            Please contact your administrator to create an employee profile for your account.
                        </p>
                        <Button
                            variant="outline"
                            className="h-11 w-full"
                            onClick={() => void signOut()}
                        >
                            <LogOut className="size-4" />
                            Sign out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6">
            <CohesanceLogo size="lg" />
            <p className="text-sm text-muted-foreground">
                Opening workspace for {profile?.name}…
            </p>
        </div>
    )
}
