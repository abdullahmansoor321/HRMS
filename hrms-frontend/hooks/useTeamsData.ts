import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface TeamData {
    team_id: number
    team_name: string
}

export function useTeamsData() {
    const supabase = createClient()

    const { data: teams, isLoading, error } = useQuery({
        queryKey: ['teams-data'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('Teams')
                .select('team_id, team_name')
                .order('team_name', { ascending: true })

            if (error) throw error
            return data as TeamData[]
        },
    })

    return {
        teams,
        isLoading,
        error,
    }
}
