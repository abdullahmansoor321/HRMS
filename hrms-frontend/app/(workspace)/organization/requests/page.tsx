import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ReviewQueue } from '@/components/review/ReviewQueue'

export const metadata: Metadata = { title: 'Organization requests | ARY Tech Attendance' }

export default function OrganizationRequestsPage() {
    return (
        <Suspense fallback={<p role="status">Loading organization requests…</p>}>
            <ReviewQueue scope="organization" />
        </Suspense>
    )
}
