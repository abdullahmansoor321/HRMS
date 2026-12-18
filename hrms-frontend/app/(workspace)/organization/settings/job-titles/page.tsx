import type { Metadata } from 'next'
import { JobTitleManagement } from '@/components/admin/JobTitleManagement'

export const metadata: Metadata = { title: 'Job titles | ARY Tech Attendance' }

export default function OrganizationJobTitlesPage() {
    return <JobTitleManagement />
}
