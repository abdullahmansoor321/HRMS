import type { ReactNode } from 'react'
import { ApplicationShell } from '@/components/workspace/ApplicationShell'

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
    return <ApplicationShell>{children}</ApplicationShell>
}
