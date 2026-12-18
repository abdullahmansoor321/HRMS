import type { ReactNode } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export default function SettingsLayout({ children }: { children: ReactNode }) {
    return <ProtectedRoute requiredRole="admin">{children}</ProtectedRoute>
}
