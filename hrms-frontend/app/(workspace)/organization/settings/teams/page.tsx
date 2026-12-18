import type { Metadata } from 'next'
import { TeamManagement } from '@/components/admin/TeamManagement'

export const metadata: Metadata = { title: 'Teams | ARY Tech Attendance' }

export default function OrganizationTeamsPage() {
    return <TeamManagement />
}
