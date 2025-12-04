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
        staleTime: 10 * 60 * 1000, // 10 minutes - job titles are static master data
        refetchInterval: false, // No background polling - job titles rarely change
        refetchOnWindowFocus: true, // Refresh when admin returns to tab
        refetchIntervalInBackground: false, // Don't poll when tab is inactive
    })

    return {
        jobTitles,
        isLoading,
        error,
    }
}
