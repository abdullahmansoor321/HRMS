import type { Metadata } from 'next'
import { RoleManagement } from '@/components/admin/RoleManagement'

export const metadata: Metadata = { title: 'Roles | ARY Tech Attendance' }

export default function OrganizationRolesPage() {
    return <RoleManagement />
}
