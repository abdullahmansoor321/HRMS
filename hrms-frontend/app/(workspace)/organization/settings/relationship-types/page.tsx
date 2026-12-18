import type { Metadata } from 'next'
import { RelationshipTypeManagement } from '@/components/admin/RelationshipTypeManagement'

export const metadata: Metadata = { title: 'Relationship types | ARY Tech Attendance' }

export default function OrganizationRelationshipTypesPage() {
    return <RelationshipTypeManagement />
}
