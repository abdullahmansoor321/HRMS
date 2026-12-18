import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'

export interface TeamMember {
    employee_id: number
    name: string
    email: string
    team_name: string
    job_title: string
}

export function useApproverTeam(options?: { enabled?: boolean }) {
    const supabase = createClient()
    const { profile } = useAuth()
    const enabled = (options?.enabled ?? true) && !!profile?.employee_id

    const { data: team, isLoading, error, refetch } = useQuery({
        queryKey: ['approver-team', profile?.employee_id],
        queryFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session?.access_token) throw new Error('Your session has ended. Sign in again.')

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/approver-team`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                    },
                }
            )

            if (!response.ok) {
                const body = await response.json().catch(() => null)
                throw new Error(body?.message || 'Failed to fetch team members')
            }

            return response.json() as Promise<TeamMember[]>
        },
        enabled,
        staleTime: 30000,
        refetchInterval: 60000,
    })

    return {
        team,
        isLoading,
        error,
        refetch,
    }
}
