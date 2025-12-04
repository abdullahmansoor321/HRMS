import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface ReportingStructure {
    structure_id: number
    employee_id: number
    reports_to_employee_id: number
    relationship_type_id: number
    Employee: { name: string; email: string }
    Manager: { name: string; email: string }
    RelationshipType: { type_name: string; used_for_attendance: boolean }
}

interface RawReportingStructure {
    structure_id: number
    employee_id: number
    reports_to_employee_id: number
    relationship_type_id: number
    Employee: { name: string; email: string } | { name: string; email: string }[]
    Manager: { name: string; email: string } | { name: string; email: string }[]
    RelationshipType: { type_name: string; used_for_attendance: boolean } | { type_name: string; used_for_attendance: boolean }[]
}

export function useReportingStructure() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: structures, isLoading, error } = useQuery({
        queryKey: ['reporting-structure'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('EmployeeReportingStructure')
                .select(`
                    structure_id,
                    employee_id,
                    reports_to_employee_id,
                    relationship_type_id,
                    Employee:Employees!EmployeeReportingStructure_employee_id_fkey(name, email),
                    Manager:Employees!EmployeeReportingStructure_reports_to_employee_id_fkey(name, email),
                    RelationshipType:ReportingRelationshipTypes(type_name, used_for_attendance)
                `)
                .order('employee_id')

            if (error) throw error
            
            // Transform data to handle potential array returns from Supabase
            return (data as RawReportingStructure[]).map((item) => ({
                ...item,
                Employee: Array.isArray(item.Employee) ? item.Employee[0] : item.Employee,
                Manager: Array.isArray(item.Manager) ? item.Manager[0] : item.Manager,
                RelationshipType: Array.isArray(item.RelationshipType) ? item.RelationshipType[0] : item.RelationshipType,
            })) as ReportingStructure[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    const createStructure = useMutation({
        mutationFn: async (payload: {
            employee_id: number
            reports_to_employee_id: number
            relationship_type_id: number
        }) => {
            const { data, error } = await supabase
                .from('EmployeeReportingStructure')
                .insert(payload)
                .select()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['reporting-structure'] })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
            queryClient.invalidateQueries({ queryKey: ['approver-team'] })
            toast.success('Reporting structure created')
        },
        onError: (error: Error) => {
            toast.error('Failed to create structure', { description: error.message })
        },
    })

    const deleteStructure = useMutation({
        mutationFn: async (structure_id: number) => {
            const { error } = await supabase
                .from('EmployeeReportingStructure')
                .delete()
                .eq('structure_id', structure_id)

            if (error) throw error
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['reporting-structure'] })
            queryClient.invalidateQueries({ queryKey: ['approver-requests'] })
            queryClient.invalidateQueries({ queryKey: ['approver-team'] })
            toast.success('Reporting structure deleted')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete structure', { description: error.message })
        },
    })

    return { structures, isLoading, error, createStructure, deleteStructure }
}
