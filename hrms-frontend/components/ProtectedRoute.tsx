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
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  // If no user, show loading (redirect is in progress)
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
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
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold text-red-500 tracking-tight">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">
          You don&apos;t have permission to access this page.
        </p>
        <Link href="/dashboard" className="mt-5 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2">
          Return to your workspace
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
