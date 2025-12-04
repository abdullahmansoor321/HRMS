import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface TeamMember {
    employee_id: number
    name: string
    email: string
    team_name: string
    job_title: string
}

export function useApproverTeam() {
    const supabase = createClient()

    const { data: team, isLoading, error } = useQuery({
        queryKey: ['approver-team'],
        queryFn: async () => {
            const { data: { session } } = await supabase.auth.getSession()

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/approver-team`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${session?.access_token}`,
                    },
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.message || 'Failed to fetch team members')
            }

            return response.json() as Promise<TeamMember[]>
        },
        staleTime: 30000,
        refetchInterval: 60000,
    })

    return {
        team,
        isLoading,
        error,
    }
}
