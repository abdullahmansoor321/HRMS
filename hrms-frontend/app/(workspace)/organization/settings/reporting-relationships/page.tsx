import type { Metadata } from 'next'
import { ReportingStructureManagement } from '@/components/admin/ReportingStructureManagement'

export const metadata: Metadata = { title: 'Reporting relationships | ARY Tech Attendance' }

export default function OrganizationReportingRelationshipsPage() {
    return <ReportingStructureManagement />
}
