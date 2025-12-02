'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole: 'admin' | 'approver' | 'employee'
}

export function ProtectedRoute({
  children,
  requiredRole,
}: ProtectedRouteProps) {
  const { isLoading, isAdmin, isApprover, isEmployee } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    const hasAccess =
      (requiredRole === 'admin' && isAdmin) ||
      (requiredRole === 'approver' && (isApprover || isAdmin)) ||
      (requiredRole === 'employee' && (isEmployee || isApprover || isAdmin))

    if (!hasAccess) {
      router.replace('/login')
    }
  }, [isLoading, isAdmin, isApprover, isEmployee, requiredRole, router])

  if (isLoading) {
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

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
        <p className="mt-2 text-gray-600">
          You don&apos;t have permission to access this page.
        </p>
      </div>
    )
  }

  return <>{children}</>
}
