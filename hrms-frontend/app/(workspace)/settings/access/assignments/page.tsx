import type { Metadata } from 'next'
import { AssignRoleManagement } from '@/components/admin/AssignRoleManagement'

export const metadata: Metadata = { title: 'Role assignments · Settings | Cohesance' }

export default function SettingsRoleAssignmentsPage() {
    return <AssignRoleManagement />
}
