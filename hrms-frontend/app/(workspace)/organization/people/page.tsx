import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmployeeList } from '@/components/admin/EmployeeList'

export const metadata: Metadata = { title: 'People | Cohesance' }

export default function OrganizationPeoplePage() {
    return (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading people directory…</p>}>
            <EmployeeList />
        </Suspense>
    )
}
