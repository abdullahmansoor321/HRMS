import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { ReviewQueue } from '@/components/review/ReviewQueue'

export const metadata: Metadata = { title: 'Inbox | Cohesance' }

export default function InboxPage() {
    return (
        <ProtectedRoute requiredRole="approver">
            <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading inbox…</p>}>
                <ReviewQueue />
            </Suspense>
        </ProtectedRoute>
    )
}
