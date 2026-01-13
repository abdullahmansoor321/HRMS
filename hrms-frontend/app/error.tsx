'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        // Log error for debugging (in production, send to error tracking service)
        console.error('[App Error]', error)
    }, [error])

    return (
        <div className="flex min-h-[80vh] items-center justify-center p-4">
            <Card className="glass-card border-border/50 max-w-md w-full">
                <CardContent className="pt-8 pb-8 text-center space-y-6">
                    {/* Error Icon */}
                    <div className="mx-auto w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
                        <AlertTriangle className="h-8 w-8 text-red-500" />
                    </div>

                    {/* Error Message */}
                    <div className="space-y-2">
                        <h2 className="text-xl font-semibold text-foreground">
                            Something went wrong
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            An unexpected error occurred. Please try again or return to the dashboard.
                        </p>
                    </div>

                    {/* Error Details (dev only) */}
                    {process.env.NODE_ENV === 'development' && error.message && (
                        <div className="bg-muted/30 rounded-lg p-3 text-left">
                            <p className="text-xs text-muted-foreground font-mono break-all">
                                {error.message}
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button onClick={reset} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            Try Again
                        </Button>
                        <Button variant="outline" asChild className="gap-2">
                            <Link href="/dashboard">
                                <Home className="h-4 w-4" />
                                Go to Dashboard
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
