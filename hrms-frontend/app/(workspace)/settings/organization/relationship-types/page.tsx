import type { Metadata } from 'next'
import { RelationshipTypeManagement } from '@/components/admin/RelationshipTypeManagement'

export const metadata: Metadata = { title: 'Relationship types · Settings | Cohesance' }

export default function SettingsRelationshipTypesPage() {
    return <RelationshipTypeManagement />
}
