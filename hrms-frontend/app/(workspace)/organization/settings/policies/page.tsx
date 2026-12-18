import type { Metadata } from 'next'
import { PolicyManagement } from '@/components/admin/PolicyManagement'

export const metadata: Metadata = { title: 'Attendance policies | ARY Tech Attendance' }

export default function OrganizationPoliciesPage() {
    return <PolicyManagement />
}
