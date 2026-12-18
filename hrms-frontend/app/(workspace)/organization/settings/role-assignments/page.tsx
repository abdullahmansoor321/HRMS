import type { Metadata } from 'next'
import { AssignRoleManagement } from '@/components/admin/AssignRoleManagement'

export const metadata: Metadata = { title: 'Role assignments | ARY Tech Attendance' }

export default function OrganizationRoleAssignmentsPage() {
    return <AssignRoleManagement />
}
