import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { TeamAttendance } from '@/components/team/TeamAttendance'

export const metadata: Metadata = { title: 'Records · Attendance | Cohesance' }

export default function AttendanceRecordsPage() {
    return (
        <ProtectedRoute requiredRole="approver">
            <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading attendance records…</p>}>
                <TeamAttendance />
            </Suspense>
        </ProtectedRoute>
    )
}
