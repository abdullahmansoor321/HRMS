import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmployeeList } from '@/components/admin/EmployeeList'

export const metadata: Metadata = { title: 'Directory · People | Cohesance' }

export default function PeopleDirectoryPage() {
    return (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading people directory…</p>}>
            <EmployeeList />
        </Suspense>
    )
}
