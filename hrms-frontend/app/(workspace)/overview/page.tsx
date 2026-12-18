import { Suspense } from 'react'
import { RoleOverview } from '@/components/dashboard/RoleOverview'

export default function OverviewPage() {
    return (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading overview…</p>}>
            <RoleOverview />
        </Suspense>
    )
}
