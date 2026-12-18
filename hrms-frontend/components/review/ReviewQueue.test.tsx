import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ReviewQueue } from '@/components/review/ReviewQueue'

vi.mock('next/navigation', () => ({
    usePathname: () => '/inbox',
    useSearchParams: () => new URLSearchParams(),
}))

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ isAdmin: false }),
}))

vi.mock('@/hooks/useApproverRequests', () => ({
    useApproverRequests: () => ({ requests: [], isLoading: false, error: null, refetch: vi.fn() }),
}))

vi.mock('@/hooks/useApproverTeam', () => ({
    useApproverTeam: () => ({ team: [], isLoading: false, error: null, refetch: vi.fn() }),
}))

vi.mock('@/hooks/usePendingRequests', () => ({
    usePendingRequests: () => ({ requests: [], isLoading: false, error: null, refetch: vi.fn() }),
}))

vi.mock('@/hooks/useReviewDecisions', () => ({
    useReviewDecisions: () => ({
        decide: vi.fn(),
        outcomes: {},
        busy: new Set(),
        announcement: { ids: [], text: '' },
    }),
}))

describe('ReviewQueue', () => {
    it('does not render a detail pane until a request is selected', () => {
        render(<ReviewQueue scope="team" />)

        expect(screen.getByRole('heading', { name: 'Pending' })).not.toBeNull()
        expect(screen.queryByRole('region', { name: 'Request detail' })).toBeNull()
    })
})
