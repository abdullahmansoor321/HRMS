import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { ReviewQueue } from '@/components/review/ReviewQueue'

export const metadata: Metadata = { title: 'Team requests | ARY Tech Attendance' }

export default function TeamRequestsPage() {
    return (
        <ProtectedRoute requiredRole="approver">
            <Suspense fallback={<p role="status">Loading team requests…</p>}>
                <ReviewQueue scope="team" />
            </Suspense>
        </ProtectedRoute>
    )
}
