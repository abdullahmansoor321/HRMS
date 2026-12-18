import type { Metadata } from 'next'
import { PersonalRequests } from '@/components/attendance/PersonalRequests'

export const metadata: Metadata = { title: 'Requests | ARY Tech Attendance' }

export default function RequestsPage() {
    return <PersonalRequests />
}
