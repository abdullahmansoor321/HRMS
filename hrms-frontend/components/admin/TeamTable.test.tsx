import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamTable } from '@/components/admin/TeamTable'
import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'

vi.mock('@/hooks/useTeamsSummary', () => ({
    useAllTeamsDailySummary: vi.fn(),
}))

const refetch = vi.fn()

describe('TeamTable', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    afterEach(() => {
        cleanup()
    })

    it('shows only team metrics supported by the live snapshot', () => {
        vi.mocked(useAllTeamsDailySummary).mockReturnValue({
            teams: [{
                team_id: 1,
                team_name: 'Engineering',
                total_employees: 3,
                present_today: 2,
                absent_today: 1,
                avg_worked_hours: 0,
            }],
            isLoading: false,
            error: null,
            refetch,
        })

        render(<TeamTable />)

        expect(screen.getByRole('region', { name: 'Team presence' })).not.toBeNull()
        expect(screen.getByRole('columnheader', { name: 'Open sessions' })).not.toBeNull()
        expect(screen.getByRole('columnheader', { name: 'No open session' })).not.toBeNull()
        expect(screen.queryByRole('columnheader', { name: /late|violation|hours/i })).toBeNull()
        expect(screen.getByRole('row', { name: /Engineering.*3.*2.*1/ })).not.toBeNull()
    })

    it('offers retry when the team snapshot cannot be loaded', () => {
        vi.mocked(useAllTeamsDailySummary).mockReturnValue({
            teams: undefined,
            isLoading: false,
            error: new Error('team summary unavailable'),
            refetch,
        })

        render(<TeamTable />)
        fireEvent.click(screen.getByRole('button', { name: 'Retry presence' }))

        expect(refetch).toHaveBeenCalledOnce()
    })
})
