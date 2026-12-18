import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApplicationShell } from '@/components/workspace/ApplicationShell'
import { useAuth } from '@/contexts/AuthContext'

vi.mock('next/navigation', () => ({
    usePathname: () => '/home',
    useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: vi.fn(),
}))

vi.mock('@/contexts/ThemeContext', () => ({
    useTheme: () => ({ theme: 'dark', toggleTheme: vi.fn() }),
}))

vi.mock('@/hooks/useAttendanceClock', () => ({
    useAttendanceClock: () => ({ day: '2026-12-18', time: '14:20' }),
}))

vi.mock('@/hooks/usePersonalRequestCue', () => ({
    usePersonalRequestCue: () => 0,
}))

vi.mock('@/components/ProtectedRoute', () => ({
    ProtectedRoute: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

function navLabels() {
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    return Array.from(nav.querySelectorAll('a')).map((a) => a.textContent?.trim())
}

describe('ApplicationShell 6-destination architecture', () => {
    afterEach(() => {
        cleanup()
    })

    it('renders 2 primary destinations for Employee', () => {
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: null,
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: false,
            isAdmin: false,
            signOut: vi.fn(),
        })

        render(<ApplicationShell><div>Body</div></ApplicationShell>)
        expect(navLabels()).toEqual(['Home', 'My work'])
    })

    it('renders 4 primary destinations for Approver', () => {
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: null,
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: true,
            isAdmin: false,
            signOut: vi.fn(),
        })

        render(<ApplicationShell><div>Body</div></ApplicationShell>)
        expect(navLabels()).toEqual(['Home', 'My work', 'Inbox', 'Attendance'])
    })

    it('renders 6 primary destinations without expanded config tables for Admin', () => {
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: null,
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: true,
            isAdmin: true,
            signOut: vi.fn(),
        })

        render(<ApplicationShell><div>Body</div></ApplicationShell>)
        expect(navLabels()).toEqual(['Home', 'My work', 'Inbox', 'People', 'Attendance', 'Settings'])
    })
})
