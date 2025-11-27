'use client'

import { createClient } from '@/lib/supabase/client'
import { AuthMeResponse } from '@/types/api'
import { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'

interface AuthContextType {
    user: User | null
    profile: AuthMeResponse | null
    isLoading: boolean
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
    }, [supabase, router])

    const fetchProfile = async () => {
        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/auth-me`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
                    },
                    cache: 'no-store', // Force fresh data
                }
            )

            if (!response.ok) throw new Error('Failed to fetch profile')

            const data: AuthMeResponse = await response.json()
            setProfile(data)
        } catch (error) {
            console.error('Error fetching profile:', error)
            setProfile(null)
        } finally {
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
    const isEmployee = profile?.roles.includes('Employee') ?? false
    const isApprover = profile?.roles.includes('Approver') ?? false
    const isAdmin = profile?.roles.includes('Admin') ?? false

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                isLoading,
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
