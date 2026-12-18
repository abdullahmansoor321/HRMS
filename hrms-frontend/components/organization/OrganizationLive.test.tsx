import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OrganizationLive } from '@/components/organization/OrganizationLive'
import { useOrgSummary } from '@/hooks/useOrgSummary'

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
            error: null,
            refetch,
        })

        render(<OrganizationLive />)

        expect(screen.getByRole('heading', { name: 'Live attendance' })).not.toBeNull()
        expect(screen.getByRole('region', { name: "Today's attendance" })).not.toBeNull()
        expect(screen.getByText('Open sessions')).not.toBeNull()
        expect(screen.getAllByText('0', { selector: 'dd' })).toHaveLength(3)
        expect(screen.getByText('Team presence table')).not.toBeNull()
        expect(screen.getByText('Live event feed')).not.toBeNull()
    })

    it('offers an explicit retry when the live summary is unavailable', () => {
        vi.mocked(useOrgSummary).mockReturnValue({
            summary: undefined,
            isLoading: false,
            error: new Error('summary unavailable'),
            refetch,
        })

        render(<OrganizationLive />)
        fireEvent.click(screen.getByRole('button', { name: 'Retry live summary' }))

        expect(screen.getByRole('status').textContent).toContain('Could not load live attendance')
        expect(refetch).toHaveBeenCalledOnce()
    })
})
