import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export interface DepartmentData {
    department_id: number
    department_name: string
}

export function useDepartmentsData() {
    const supabase = createClient()

    const { data: departments, isLoading, error } = useQuery({
        queryKey: ['departments-data'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('Departments')
                .select('department_id, department_name')
                .order('department_name', { ascending: true })

            if (error) throw error
            return data as DepartmentData[]
        },
    })

    return {
        departments,
        isLoading,
        error,
    }
}
