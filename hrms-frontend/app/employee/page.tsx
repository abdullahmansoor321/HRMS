'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ProtectedRoute } from '@/components/ProtectedRoute'

function EmployeeWorkspaceRedirect() {
    const router = useRouter()
    const view = useSearchParams().get('view')
    const destination = view === 'history' ? '/attendance/history'
        : view === 'requests' ? '/attendance/requests' : '/attendance/today'

    useEffect(() => {
        router.replace(destination)
    }, [destination, router])

    return <p role="status" className="p-6">Opening attendance workspace…</p>
}

export default function EmployeeDashboard() {
    return (
        <ProtectedRoute requiredRole="employee">
            <Suspense fallback={<p role="status" className="p-6">Opening attendance workspace…</p>}>
                <EmployeeWorkspaceRedirect />
            </Suspense>
        </ProtectedRoute>
    )
}
