import type { Metadata } from 'next'
import { ExceptionDaysManagement } from '@/components/admin/ExceptionDaysManagement'

export const metadata: Metadata = { title: 'Exception days · Settings | Cohesance' }

export default function SettingsExceptionDaysPage() {
    return <ExceptionDaysManagement />
}
