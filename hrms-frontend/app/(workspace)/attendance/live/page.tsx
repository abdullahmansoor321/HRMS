import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { OrganizationLive } from '@/components/organization/OrganizationLive'

export const metadata: Metadata = { title: 'Live · Attendance | Cohesance' }

export default function AttendanceLivePage() {
    return (
        <ProtectedRoute requiredRole="admin">
            <OrganizationLive />
        </ProtectedRoute>
    )
}
