import type { Metadata } from 'next'
import { RoleManagement } from '@/components/admin/RoleManagement'

export const metadata: Metadata = { title: 'Roles · Settings | Cohesance' }

export default function SettingsRolesPage() {
    return <RoleManagement />
}
