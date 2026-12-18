import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PersonalHistory } from '@/components/attendance/PersonalHistory'

export const metadata: Metadata = { title: 'History | ARY Tech Attendance' }

export default function HistoryPage() {
    return (
        <Suspense fallback={<p role="status">Loading attendance history…</p>}>
            <PersonalHistory />
        </Suspense>
    )
}
