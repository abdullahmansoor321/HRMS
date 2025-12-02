'use client'

import { createClient } from '@/lib/supabase/client'
import { AuthMeResponse } from '@/types/api'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'

interface AuthContextType {
    user: User | null
    profile: AuthMeResponse | null
    isLoading: boolean
    noEmployeeProfile: boolean
    isEmployee: boolean
    isApprover: boolean
    isAdmin: boolean
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [profile, setProfile] = useState<AuthMeResponse | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [noEmployeeProfile, setNoEmployeeProfile] = useState(false)
    const supabase = createClient()
    const router = useRouter()

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null)
            if (session?.user) {
                fetchProfile()
            } else {
                setIsLoading(false)
            }
        })

        // Listen for auth changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            setUser(session?.user ?? null)
            if (session?.user) {
                fetchProfile()
            } else {
                setProfile(null)
                setIsLoading(false)
                // Redirect to login when signed out
                if (event === 'SIGNED_OUT') {
                    router.replace('/login')
                }
            }
        })

        return () => subscription.unsubscribe()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [supabase, router])

    const fetchProfile = async (retryCount = 0) => {
        try {
            const session = (await supabase.auth.getSession()).data.session
            if (!session?.access_token) {
                console.error('[Auth] No access token available')
                setProfile(null)
                setIsLoading(false)
                return
            }

            const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/auth-me`

            let response
            try {
                response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                        'Content-Type': 'application/json',
                    },
                    cache: 'no-store',
                })
            } catch (fetchError) {
                console.error('[Auth] Fetch request failed:', fetchError)
                throw fetchError
            }

            if (!response.ok) {
                const errorText = await response.text()
                console.error('[Auth] Profile fetch failed:', response.status, errorText)
                
                // Check if it's a 404 - user authenticated but no employee profile
                if (response.status === 404) {
                    setNoEmployeeProfile(true)
                    setProfile(null)
                    setIsLoading(false)
                    return
                }
                
                throw new Error(`Failed to fetch profile: ${response.status} - ${errorText}`)
            }

            // Success - reset noEmployeeProfile flag
            setNoEmployeeProfile(false)

            const data: AuthMeResponse = await response.json()

            // Validate roles exist
            if (!data.roles || data.roles.length === 0) {
                console.warn('[Auth] No roles found in profile, retrying...')
                if (retryCount < 2) {
                    // Retry after a short delay
                    setTimeout(() => fetchProfile(retryCount + 1), 1000)
                    return  // Don't set loading to false yet
                }
            }

            setProfile(data)
            setIsLoading(false)
        } catch (error) {
            console.error('[Auth] Error fetching profile:', error instanceof Error ? error.message : error)
            setProfile(null)
            setIsLoading(false)
        }
    }

    const signOut = async () => {
        await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
        router.replace('/login')
    }

    // Role helpers
    const isEmployee = profile?.roles?.includes('Employee') ?? false
    const isApprover = profile?.roles?.includes('Approver') ?? false
    const isAdmin = profile?.roles?.includes('Admin') ?? false

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                isLoading,
                noEmployeeProfile,
                isEmployee,
                isApprover,
                isAdmin,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
