import type { Metadata } from 'next'
import { OrganizationLive } from '@/components/organization/OrganizationLive'

export const metadata: Metadata = { title: 'Live attendance | ARY Tech Attendance' }

export default function OrganizationLivePage() {
    return <OrganizationLive />
}
