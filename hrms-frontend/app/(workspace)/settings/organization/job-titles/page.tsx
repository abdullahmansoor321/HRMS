import type { Metadata } from 'next'
import { JobTitleManagement } from '@/components/admin/JobTitleManagement'

export const metadata: Metadata = { title: 'Job titles · Settings | Cohesance' }

export default function SettingsJobTitlesPage() {
    return <JobTitleManagement />
}
