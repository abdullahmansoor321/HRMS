import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivityTicker } from '@/components/admin/ActivityTicker'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'

vi.mock('@/hooks/useAdminActivityFeed', () => ({
    useAdminActivityFeed: vi.fn(),
}))

const refetch = vi.fn()

describe('ActivityTicker', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    afterEach(() => {
        cleanup()
    })

    it('shows a real empty event state instead of synthesizing employee activity', () => {
        vi.mocked(useAdminActivityFeed).mockReturnValue({
            activities: [],
            hasData: true,
            isLoading: false,
            isFetching: false,
            error: null,
            refetch,
        })

        render(<ActivityTicker />)

        expect(screen.getByRole('region', { name: 'Recent activity' })).not.toBeNull()
        expect(screen.getByText('No attendance events recorded today.')).not.toBeNull()
    })

    it('offers retry when the event feed is unavailable', () => {
        vi.mocked(useAdminActivityFeed).mockReturnValue({
            activities: [],
            hasData: false,
            isLoading: false,
            isFetching: false,
            error: new Error('feed unavailable'),
            refetch,
        })

        render(<ActivityTicker />)
        fireEvent.click(screen.getByRole('button', { name: 'Retry activity feed' }))

        expect(refetch).toHaveBeenCalledOnce()
    })

    it('shows recorded events and filters them by employee', () => {
        vi.mocked(useAdminActivityFeed).mockReturnValue({
            activities: [{
                event_id: 1,
                employee_id: 7,
                employee_name: 'Alex Morgan',
                employee_email: 'alex@example.test',
                event_type: 'CHECK_IN',
                event_timestamp: '2026-12-17T04:30:00Z',
                formatted_time: '09:30',
                formatted_date: '17 Dec 2026',
            }],
            hasData: true,
            isLoading: false,
            isFetching: false,
            error: null,
            refetch,
        })

        render(<ActivityTicker />)

        expect(screen.getByText('Alex Morgan')).not.toBeNull()
        expect(screen.getByText('Checked in')).not.toBeNull()
        fireEvent.change(screen.getByRole('searchbox', { name: 'Search activity' }), { target: { value: 'absent' } })
        expect(screen.getByText('No events match this search.')).not.toBeNull()
    })
})
