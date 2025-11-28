import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface JobTitle {
    job_title_id: number
    title_name: string
    title_code: string
}

export function useJobTitles() {
    const supabase = createClient()

    const { data: jobTitles, isLoading, error } = useQuery({
        queryKey: ['job-titles'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('JobTitles')
                .select('job_title_id, title_name, title_code')
                .eq('is_active', true)
                .order('title_name', { ascending: true })

            if (error) throw error
            return data as JobTitle[]
        },
    })

    return {
        jobTitles,
        isLoading,
        error,
    }
}
