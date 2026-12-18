import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AttendanceReport } from '@/components/organization/AttendanceReport'

export const metadata: Metadata = { title: 'Attendance report | ARY Tech Attendance' }

export default function OrganizationAttendanceReportPage() {
    return (
        <Suspense fallback={<p role="status">Loading attendance report…</p>}>
            <AttendanceReport />
        </Suspense>
    )
}
