import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { TeamAttendance } from '@/components/team/TeamAttendance'

export const metadata: Metadata = { title: 'Team attendance | ARY Tech Attendance' }

export default function TeamAttendancePage() {
    return (
        <ProtectedRoute requiredRole="approver">
            <Suspense fallback={<p role="status">Loading team attendance…</p>}>
                <TeamAttendance />
            </Suspense>
        </ProtectedRoute>
    )
}
