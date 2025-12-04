import { createClient } from '@/lib/supabase/client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface RelationshipType {
    relationship_type_id: number
    type_name: string
    description?: string | null
    used_for_attendance: boolean
    created_at: string
    updated_at: string
}

export interface CreateRelationshipTypePayload {
    type_name: string
    description?: string | null
    used_for_attendance: boolean
}

export interface UpdateRelationshipTypePayload {
    relationship_type_id: number
    type_name?: string
    description?: string | null
    used_for_attendance?: boolean
}

export function useRelationshipTypes() {
    const supabase = createClient()
    const queryClient = useQueryClient()

    const { data: relationshipTypes, isLoading, error } = useQuery({
        queryKey: ['relationship-types'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('ReportingRelationshipTypes')
                .select('*')
                .order('relationship_type_id')

            if (error) throw error
            return data as RelationshipType[]
        },
        staleTime: 60000,
        refetchInterval: 120000,
    })

    const createRelationshipType = useMutation({
        mutationFn: async (payload: CreateRelationshipTypePayload) => {
            const { data, error } = await supabase
                .from('ReportingRelationshipTypes')
                .insert([payload])
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['relationship-types'] })
            toast.success('Relationship type created successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to create relationship type', { description: error.message })
        },
    })

    const updateRelationshipType = useMutation({
        mutationFn: async (payload: UpdateRelationshipTypePayload) => {
            const { relationship_type_id, ...updateData } = payload
            const { data, error } = await supabase
                .from('ReportingRelationshipTypes')
                .update(updateData)
                .eq('relationship_type_id', relationship_type_id)
                .select()
                .single()

            if (error) throw error
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['relationship-types'] })
            toast.success('Relationship type updated successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to update relationship type', { description: error.message })
        },
    })

    const deleteRelationshipType = useMutation({
        mutationFn: async (relationship_type_id: number) => {
            const { error } = await supabase
                .from('ReportingRelationshipTypes')
                .delete()
                .eq('relationship_type_id', relationship_type_id)

            if (error) throw error
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['relationship-types'] })
            toast.success('Relationship type deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete relationship type', { description: error.message })
        },
    })

    return { 
        relationshipTypes, 
        isLoading, 
        error, 
        createRelationshipType, 
        updateRelationshipType, 
        deleteRelationshipType 
    }
}
