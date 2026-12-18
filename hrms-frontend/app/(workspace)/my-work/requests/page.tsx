import type { Metadata } from 'next'
import { PersonalRequests } from '@/components/attendance/PersonalRequests'

export const metadata: Metadata = { title: 'Requests · My work | Cohesance' }

export default function MyWorkRequestsPage() {
    return <PersonalRequests />
}
