import type { Metadata } from 'next'
import { ReportingStructureManagement } from '@/components/admin/ReportingStructureManagement'
import { PeopleShell } from '@/components/people/PeopleShell'

export const metadata: Metadata = { title: 'Reporting structure · People | Cohesance' }

export default function PeopleStructurePage() {
    return (
        <PeopleShell>
            <ReportingStructureManagement />
        </PeopleShell>
    )
}
