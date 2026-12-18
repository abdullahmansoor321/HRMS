import type { Metadata } from 'next'
import { TeamManagement } from '@/components/admin/TeamManagement'
import { PeopleShell } from '@/components/people/PeopleShell'

export const metadata: Metadata = { title: 'Departments · People | Cohesance' }

export default function PeopleDepartmentsPage() {
    return (
        <PeopleShell>
            <TeamManagement />
        </PeopleShell>
    )
}
