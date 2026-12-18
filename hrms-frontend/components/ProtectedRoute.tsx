'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole: 'admin' | 'approver' | 'employee'
}

export function ProtectedRoute({
  children,
  requiredRole,
}: ProtectedRouteProps) {
  const { user, isLoading, isAdmin, isApprover, isEmployee } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    // If no user (signed out), redirect to login - don't show Access Denied
    if (!user) {
      router.replace('/login')
      return
    }

  }, [user, isLoading, router])

  // Show loading while auth state is being determined
  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  const hasAccess =
    (requiredRole === 'admin' && isAdmin) ||
    (requiredRole === 'approver' && (isApprover || isAdmin)) ||
    (requiredRole === 'employee' && (isEmployee || isApprover || isAdmin))

  // Only show Access Denied if user IS logged in but doesn't have the right role
  if (!hasAccess) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-attendance-negative">Access Denied</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          You don&apos;t have permission to access this workspace view.
        </p>
        <Link href="/home" className="cohesance-gold-cta mt-5 rounded-lg px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Return to your workspace
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
