import type { Metadata } from 'next'
import { PolicyManagement } from '@/components/admin/PolicyManagement'

export const metadata: Metadata = { title: 'Attendance policies · Settings | Cohesance' }

export default function SettingsPoliciesPage() {
    return <PolicyManagement />
}
