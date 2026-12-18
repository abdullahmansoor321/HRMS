import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RoleOverview } from '@/components/dashboard/RoleOverview'

export const metadata: Metadata = { title: 'Home | Cohesance' }

export default function HomePage() {
    return (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading home…</p>}>
            <RoleOverview />
        </Suspense>
    )
}
