import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface TeamWithStats {
    team_id: number
    team_name: string
    default_policy_id: number | null
    employee_count?: number
    AttendancePolicies?: {
        policy_name: string
    } | null
}

export interface CreateTeamPayload {
    team_name: string
    default_policy_id?: number | null
}

export interface UpdateTeamPayload {
    team_id: number
    team_name?: string
    default_policy_id?: number | null
}

export function useTeams() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: teams, isLoading, error } = useQuery({
        queryKey: ['teams'],
        queryFn: async () => {
            // Fetch teams with their default policies
            const { data: teamsData, error: teamError } = await supabase
                .from('Teams')
                .select(`
                    *,
                    AttendancePolicies (policy_name)
                `)
                .order('team_name', { ascending: true })

            if (teamError) throw teamError

            // Fetch employee counts per team
            const { data: empCounts, error: empError } = await supabase
                .from('Employees')
                .select('team_id')
                .eq('is_active', true)

            if (empError) throw empError

            // Calculate counts
            const countMap = new Map<number, number>()
            empCounts?.forEach(emp => {
                if (emp.team_id) {
                    countMap.set(emp.team_id, (countMap.get(emp.team_id) || 0) + 1)
                }
            })

            // Merge counts with teams
            const teamsWithCounts = teamsData?.map(team => ({
                ...team,
                employee_count: countMap.get(team.team_id) || 0
            }))

            return teamsWithCounts as TeamWithStats[]
        },
        staleTime: 30000,
        refetchInterval: 60000,
    })

    const createTeam = useMutation({
        mutationFn: async (payload: CreateTeamPayload) => {
            const { data, error } = await supabase
                .from('Teams')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teams'] })
            queryClient.invalidateQueries({ queryKey: ['teams-data'] })
            toast.success('Team created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create team', {
                description: error.message,
            })
        },
    })

    const updateTeam = useMutation({
        mutationFn: async (payload: UpdateTeamPayload) => {
            const { team_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('Teams')
                .update(updateData)
                .eq('team_id', team_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teams'] })
            queryClient.invalidateQueries({ queryKey: ['teams-data'] })
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            toast.success('Team updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update team', {
                description: error.message,
            })
        },
    })

    const deleteTeam = useMutation({
        mutationFn: async (teamId: number) => {
            const { data, error } = await supabase
                .from('Teams')
                .delete()
                .eq('team_id', teamId)

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teams'] })
            queryClient.invalidateQueries({ queryKey: ['teams-data'] })
            queryClient.invalidateQueries({ queryKey: ['employees'] })
            queryClient.invalidateQueries({ queryKey: ['team-summary'] })
            toast.success('Team deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete team', {
                description: error.message,
            })
        },
    })

    return {
        teams,
        isLoading,
        error,
        createTeam,
        updateTeam,
        deleteTeam,
    }
}
