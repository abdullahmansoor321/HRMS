import type { Metadata } from 'next'
import { AttendanceToday } from '@/components/attendance/AttendanceToday'

export const metadata: Metadata = { title: 'My work | Cohesance' }

export default function MyWorkTodayPage() {
    return <AttendanceToday />
}
