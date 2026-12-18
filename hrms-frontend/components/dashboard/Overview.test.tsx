import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RoleOverview } from '@/components/dashboard/RoleOverview'
import { useAuth } from '@/contexts/AuthContext'
import { useAttendance } from '@/hooks/useAttendance'
import { useAttendanceClock } from '@/hooks/useAttendanceClock'
import { useAttendanceSummary } from '@/hooks/useAttendanceSummary'
import { useDailySummary } from '@/hooks/useDailySummary'
import { useMyRequests } from '@/hooks/useMyRequests'
import { useApproverRequests } from '@/hooks/useApproverRequests'
import { useApproverTeam } from '@/hooks/useApproverTeam'
import { useTeamSummary } from '@/hooks/useTeamSummary'
import { useOrgSummary } from '@/hooks/useOrgSummary'
import { useAllTeamsDailySummary } from '@/hooks/useTeamsSummary'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'
import { usePendingRequests } from '@/hooks/usePendingRequests'
import { useMonthlyAttendance } from '@/components/attendance/MyMonthlyStats'

const replaceMock = vi.fn()
let searchParamView: string | null = null

vi.mock('next/navigation', () => ({
    useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
    usePathname: () => '/home',
    useSearchParams: () => ({
        get: (key: string) => (key === 'view' ? searchParamView : null),
    }),
}))

vi.mock('@/contexts/AuthContext', () => ({
    useAuth: vi.fn(),
}))

vi.mock('@/hooks/useAttendanceClock', () => ({
    useAttendanceClock: vi.fn(),
}))

vi.mock('@/hooks/useAttendance', () => ({
    useAttendance: vi.fn(),
}))

vi.mock('@/hooks/useDailySummary', () => ({
    useDailySummary: vi.fn(),
}))

vi.mock('@/hooks/useAttendanceSummary', () => ({
    useAttendanceSummary: vi.fn(),
}))

vi.mock('@/hooks/useMyRequests', () => ({
    useMyRequests: vi.fn(),
}))

vi.mock('@/components/attendance/MyMonthlyStats', () => ({
    useMonthlyAttendance: vi.fn(),
}))

vi.mock('@/components/attendance/MissingEntryModal', () => ({
    MissingEntryModal: ({ triggerLabel }: { triggerLabel?: string }) => (
        <button type="button">{triggerLabel ?? 'Request correction'}</button>
    ),
}))

vi.mock('@/hooks/useApproverRequests', () => ({
    useApproverRequests: vi.fn(),
}))

vi.mock('@/hooks/useApproverTeam', () => ({
    useApproverTeam: vi.fn(),
}))

vi.mock('@/hooks/useTeamSummary', () => ({
    useTeamSummary: vi.fn(),
}))

vi.mock('@/hooks/useOrgSummary', () => ({
    useOrgSummary: vi.fn(),
}))

vi.mock('@/hooks/useTeamsSummary', () => ({
    useAllTeamsDailySummary: vi.fn(),
}))

vi.mock('@/hooks/useAdminActivityFeed', () => ({
    useAdminActivityFeed: vi.fn(),
}))

vi.mock('@/hooks/usePendingRequests', () => ({
    usePendingRequests: vi.fn(),
}))

vi.mock('@/hooks/useReviewDecisions', () => ({
    useReviewDecisions: () => ({
        decide: vi.fn(),
        outcomes: {},
        busy: new Set(),
        announcement: { ids: [], text: '' },
    }),
}))

vi.mock('@/components/review/ReviewEvidence', () => ({
    ReviewEvidence: () => <div>Recorded that day</div>,
}))

describe('RoleOverview dashboards', () => {
    afterEach(() => {
        cleanup()
    })

    beforeEach(() => {
        vi.clearAllMocks()
        searchParamView = null

        vi.mocked(useAttendanceClock).mockReturnValue({
            day: '2026-12-18',
            time: '10:30',
        })

        vi.mocked(useAttendance).mockReturnValue({
            todayEvents: [],
            latestEvent: {
                event_id: 1,
                employee_id: 42,
                event_type: 'CHECK_IN',
                event_timestamp: '2026-12-18T09:04:00+05:00',
            },
            latestError: null,
            refetchLatest: vi.fn(),
            checkInTime: null,
            isLoading: false,
            isCheckedIn: true,
            checkIn: vi.fn(),
            checkOut: vi.fn(),
            isCheckingIn: false,
            isCheckingOut: false,
            checkInStep: 'idle',
            checkOutStep: 'idle',
            checkInError: null,
            checkOutError: null,
        })

        vi.mocked(useDailySummary).mockReturnValue({
            summary: {
                employee_id: 42,
                date: '2026-12-18',
                first_check_in: '2026-12-18T09:04:00+05:00',
                last_check_out: null,
                worked_hours: 4.43,
                core_hours_info: { start: '10:00:00', end: '16:00:00' },
                core_absence_hours: 0,
                penalty_hours: 0,
                base_required_hours: 8,
                effective_required_hours: 8,
                violation_hours: 0,
                status: 'OK',
                sessions: [{ check_in: '2026-12-18T09:04:00+05:00', check_out: null, duration_hours: 4.43, is_ongoing: true }],
            },
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useAttendanceSummary).mockReturnValue({
            summary: undefined,
            days: [
                {
                    date: '2026-12-14',
                    first_check_in: '2026-12-14T09:00:00+05:00',
                    last_check_out: '2026-12-14T17:15:00+05:00',
                    worked_hours: 8.25,
                    core_absence_hours: 0,
                    penalty_hours: 0,
                    base_required_hours: 8,
                    effective_required_hours: 8,
                    violation_hours: 0,
                    status: 'OK',
                },
            ],
            totalWorkedHours: 8.25,
            totalRequiredHours: 8,
            totalViolationHours: 0,
            totalCompensatoryHours: 0,
            netViolationHours: 0,
            totalLeaves: 0,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useMonthlyAttendance).mockReturnValue({
            stats: {
                monthName: 'December 2026',
                workingDays: 14,
                daysWorked: 13,
                totalWorkedHours: 104,
                totalViolationHours: 0,
                netViolationHours: 0,
                daysWithViolations: 0,
                daysOK: 13,
                leaveDays: 0,
                expectedHours: 104,
                attendanceRate: 100,
                avgDailyHours: 8,
                streak: 13,
            },
            isLoading: false,
            error: null,
            refetch: vi.fn(),
            yesterdayStr: '2026-12-17',
        })

        vi.mocked(useMyRequests).mockReturnValue({
            requests: [
                {
                    request_id: 1048,
                    date_of_entry: '2026-12-16',
                    entry_type: 'CHECK_OUT',
                    proposed_time: '2026-12-16T18:10:00+05:00',
                    reason: 'Missed check-out after client call',
                    status: 'PENDING',
                    created_at: '2026-12-17T09:00:00+05:00',
                    reviewed_at: null,
                },
            ],
            pendingCount: 1,
            approvedCount: 0,
            rejectedCount: 0,
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useApproverTeam).mockReturnValue({
            team: [
                { employee_id: 10, name: 'Fatima Khan', email: 'fatima@example.com', team_name: 'Product', job_title: 'Designer' },
            ],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useApproverRequests).mockReturnValue({
            requests: [
                {
                    request_id: 501,
                    employee_id: 10,
                    employee_name: 'Fatima Khan',
                    date_of_entry: '2026-12-17',
                    entry_type: 'CHECK_IN',
                    proposed_time: '2026-12-17T09:15:00+05:00',
                    reason: 'Forgot badge at reception',
                    status: 'PENDING',
                    created_at: '2026-12-17T11:00:00+05:00',
                    reviewed_at: null,
                    reviewed_by: null,
                },
            ],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useTeamSummary).mockReturnValue({
            summaries: [
                {
                    employee_id: 10,
                    name: 'Fatima Khan',
                    email: 'fatima@example.com',
                    team_name: 'Product',
                    job_title: 'Designer',
                    summaryState: 'available',
                    total_worked_hours: 31.5,
                    total_required_hours: 32,
                    total_violation_hours: 0.5,
                    total_compensatory_hours: 0,
                    net_violation_hours: 0.5,
                    exception_days: 0,
                    leave_days: 0,
                },
            ],
            teamTotals: {
                totalWorkedHours: 31.5,
                totalViolationHours: 0.5,
                totalExceptionDays: 0,
                teamSize: 1,
            },
            isLoading: false,
            error: null,
            refetch: vi.fn(),
            refetchTeam: vi.fn(),
        })

        vi.mocked(useOrgSummary).mockReturnValue({
            summary: {
                total_employees: 48,
                total_teams: 6,
                present_today: 37,
                absent_today: 11,
                avg_worked_hours: 6.5,
            },
            isLoading: false,
            isFetching: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useAllTeamsDailySummary).mockReturnValue({
            teams: [
                { team_id: 1, team_name: 'Engineering', total_employees: 20, present_today: 17, absent_today: 3, avg_worked_hours: 6.8 },
                { team_id: 2, team_name: 'Product', total_employees: 8, present_today: 0, absent_today: 8, avg_worked_hours: 0 },
            ],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(useAdminActivityFeed).mockReturnValue({
            activities: [
                {
                    event_id: 901,
                    employee_id: 10,
                    employee_name: 'Fatima Khan',
                    employee_email: 'fatima@example.com',
                    event_type: 'CHECK_IN',
                    event_timestamp: '2026-12-18T09:02:00+05:00',
                    formatted_time: '09:02',
                    formatted_date: '18 Dec 2026',
                },
            ],
            hasData: true,
            isLoading: false,
            isFetching: false,
            error: null,
            refetch: vi.fn(),
        })

        vi.mocked(usePendingRequests).mockReturnValue({
            requests: [],
            isLoading: false,
            error: null,
            refetch: vi.fn(),
        })
    })

    it('renders the Employee overview for single-role employees without role switcher', () => {
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: {
                employee_id: 42,
                name: 'Arjun Menon',
                email: 'arjun@example.com',
                roles: ['Employee'],
                JobTitles: null,
                Teams: null,
                job_title_id: null,
                team_id: null,
                joined_at: null,
                policy_override_id: null,
                is_active: true,
                created_at: '',
                updated_at: '',
                serverDateTime: '2026-12-18 10:30:00',
                serverDate: '2026-12-18',
                serverTime: '10:30:00',
                serverTimeISO: '2026-12-18T10:30:00+05:00',
            },
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: false,
            isAdmin: false,
            signOut: vi.fn(),
        })

        render(<RoleOverview />)

        expect(screen.getByRole('heading', { name: 'Good morning, Arjun' })).not.toBeNull()
        expect(screen.queryByRole('tablist', { name: 'Overview perspective' })).toBeNull()
        expect(screen.getByRole('button', { name: 'Check Out' })).not.toBeNull()
        expect(screen.getByText('Missed check-out after client call')).not.toBeNull()
    })

    it('renders Approver overview by default for Approver+Employee and prevents unauthorized admin view', () => {
        searchParamView = 'admin'
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: {
                employee_id: 7,
                name: 'Hassan Siddiqui',
                email: 'hassan@example.com',
                roles: ['Employee', 'Approver'],
                JobTitles: null,
                Teams: null,
                job_title_id: null,
                team_id: null,
                joined_at: null,
                policy_override_id: null,
                is_active: true,
                created_at: '',
                updated_at: '',
                serverDateTime: '2026-12-18 10:30:00',
                serverDate: '2026-12-18',
                serverTime: '10:30:00',
                serverTimeISO: '2026-12-18T10:30:00+05:00',
            },
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: true,
            isAdmin: false,
            signOut: vi.fn(),
        })

        render(<RoleOverview />)

        expect(screen.getByRole('heading', { name: 'Team Supervision' })).not.toBeNull()
        expect(screen.queryByRole('tab', { name: 'Organization' })).toBeNull()
        expect(screen.getByText('Forgot badge at reception')).not.toBeNull()
    })

    it('renders Admin command center and allows perspective switching for Admin', () => {
        vi.mocked(useAuth).mockReturnValue({
            user: null,
            profile: {
                employee_id: 1,
                name: 'Nida Khalid',
                email: 'nida@example.com',
                roles: ['Employee', 'Approver', 'Admin'],
                JobTitles: null,
                Teams: null,
                job_title_id: null,
                team_id: null,
                joined_at: null,
                policy_override_id: null,
                is_active: true,
                created_at: '',
                updated_at: '',
                serverDateTime: '2026-12-18 10:30:00',
                serverDate: '2026-12-18',
                serverTime: '10:30:00',
                serverTimeISO: '2026-12-18T10:30:00+05:00',
            },
            serverTimeAnchor: null,
            isLoading: false,
            noEmployeeProfile: false,
            isEmployee: true,
            isApprover: true,
            isAdmin: true,
            signOut: vi.fn(),
        })

        render(<RoleOverview />)

        expect(screen.getByRole('heading', { name: 'Workforce Overview' })).not.toBeNull()
        expect(screen.getByText('37')).not.toBeNull()
        expect(screen.getByText('Engineering')).not.toBeNull()

        fireEvent.click(screen.getByRole('tab', { name: 'Team' }))
        expect(replaceMock).toHaveBeenCalledWith('/home?view=approver', { scroll: false })
    })
})
