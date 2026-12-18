import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OrganizationLive } from '@/components/organization/OrganizationLive'
import { useOrgSummary } from '@/hooks/useOrgSummary'

vi.mock('next/navigation', () => ({
    usePathname: () => '/attendance/live',
}))

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ isAdmin: true, isApprover: true, isEmployee: true }),
}))

vi.mock('@/hooks/useAttendanceClock', () => ({
    useAttendanceClock: () => ({ day: '2026-12-18', time: '14:20' }),
}))

vi.mock('@/hooks/useOrgSummary', () => ({
    useOrgSummary: vi.fn(),
}))

vi.mock('@/components/admin/TeamTable', () => ({
    TeamTable: () => <div>Team presence table</div>,
}))

vi.mock('@/components/admin/ActivityTicker', () => ({
    ActivityTicker: () => <div>Live event feed</div>,
}))

const refetch = vi.fn()

describe('OrganizationLive', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    afterEach(() => {
        cleanup()
    })

    it('shows successful zero presence counts without omitting live sections', () => {
        vi.mocked(useOrgSummary).mockReturnValue({
            summary: {
                total_employees: 0,
                total_teams: 0,
                present_today: 0,
                absent_today: 0,
                avg_worked_hours: 0,
            },
            isLoading: false,
            isFetching: false,
            error: null,
            refetch,
        })

        render(<OrganizationLive />)

        expect(screen.getByRole('heading', { name: 'Attendance' })).not.toBeNull()
        expect(screen.getByRole('region', { name: 'Current open check-in snapshot' })).not.toBeNull()
        expect(screen.getByText('Open sessions')).not.toBeNull()
        expect(screen.getAllByText('0', { selector: 'dd' })).toHaveLength(3)
        expect(screen.getByText('Team presence table')).not.toBeNull()
        expect(screen.getByText('Live event feed')).not.toBeNull()
    })

    it('offers an explicit retry when the live summary is unavailable', () => {
        vi.mocked(useOrgSummary).mockReturnValue({
            summary: undefined,
            isLoading: false,
            isFetching: false,
            error: new Error('summary unavailable'),
            refetch,
        })

        render(<OrganizationLive />)
        fireEvent.click(screen.getByRole('button', { name: 'Retry live summary' }))

        expect(screen.getByRole('status').textContent).toContain('Could not load live attendance')
        expect(refetch).toHaveBeenCalledOnce()
    })
})
