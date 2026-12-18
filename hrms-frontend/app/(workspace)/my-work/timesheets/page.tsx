import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PersonalHistory } from '@/components/attendance/PersonalHistory'

export const metadata: Metadata = { title: 'Timesheets · My work | Cohesance' }

export default function MyWorkTimesheetsPage() {
    return (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading timesheets…</p>}>
            <PersonalHistory />
        </Suspense>
    )
}
