import type { Metadata } from 'next'
import { ExceptionDaysManagement } from '@/components/admin/ExceptionDaysManagement'

export const metadata: Metadata = { title: 'Exception days | ARY Tech Attendance' }

export default function OrganizationExceptionDaysPage() {
    return <ExceptionDaysManagement />
}
