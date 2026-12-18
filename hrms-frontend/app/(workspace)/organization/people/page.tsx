import type { Metadata } from 'next'
import { EmployeeList } from '@/components/admin/EmployeeList'

export const metadata: Metadata = { title: 'People | ARY Tech Attendance' }

export default function OrganizationPeoplePage() {
    return <EmployeeList />
}
