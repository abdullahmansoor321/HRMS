import type { Metadata } from 'next'
import { AttendanceToday } from '@/components/attendance/AttendanceToday'

export const metadata: Metadata = {
    title: 'Today | ARY Tech Attendance',
}

export default function TodayPage() {
    return <AttendanceToday />
}
