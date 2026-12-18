'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CohesanceLogo } from '@/components/brand/CohesanceLogo'

export default function LoginPage() {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const router = useRouter()
    const supabase = createClient()
    const isDev = process.env.NODE_ENV === 'development'

    // Check if user is already logged in and redirect
    useEffect(() => {
        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (session) {
                router.replace('/dashboard')
            }
        }

        checkSession()

        // Listen for auth state changes (handles both email login and OAuth callback)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            console.log('[Login] Auth state change:', event)
            if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
                // Redirect to dashboard - it will handle role-based routing
                router.replace('/dashboard')
            }
        })

        return () => subscription.unsubscribe()
    }, [supabase, router])

    const handleEmailLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setLoading(true)
            setError(null)

            // Proceed with email login
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (error) throw error
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to sign in')
            setLoading(false)
        }
    }

    const handleGoogleLogin = async () => {
        try {
            setLoading(true)
            setError(null)

            // Proceed with Google OAuth
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                },
            })

            if (error) throw error
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to sign in')
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl lg:grid lg:grid-cols-[1.05fr_1fr]">
                <div className="cohesance-hero-band hidden flex-col justify-between border-r border-border p-10 lg:flex">
                    <CohesanceLogo size="lg" />
                    <div className="space-y-4">
                        <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-foreground">
                            Precision workforce attendance and operational oversight.
                        </h1>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Real-time shift tracking in Pakistan Standard Time, policy-backed timesheets, and auditable correction approvals in one unified platform.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 border-t border-border/80 pt-5 text-xs text-muted-foreground">
                        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                        <span>Cohesance Enterprise Workforce Platform</span>
                    </div>
                </div>

                <div className="px-7 py-10 sm:px-10">
                    <div className="mb-8 text-center lg:text-left">
                        <div className="mb-4 flex justify-center lg:hidden">
                            <CohesanceLogo size="lg" />
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-foreground">Sign in</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Access your Cohesance workspace</p>
                    </div>

                    {error && (
                        <div className="mb-4 rounded-lg border border-attendance-negative/35 bg-attendance-negative-surface p-3">
                            <p className="text-sm text-attendance-negative">{error}</p>
                        </div>
                    )}

                    <div className="space-y-5">
                        {isDev && (
                            <>
                                {/* Email/Password Form */}
                                <form onSubmit={handleEmailLogin} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-sm font-medium text-foreground">Email</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@company.com"
                                            required
                                            disabled={loading}
                                            className="h-11"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="password" className="text-sm font-medium text-foreground">Password</Label>
                                        <Input
                                            id="password"
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter your password"
                                            required
                                            disabled={loading}
                                            className="h-11"
                                        />
                                    </div>
                                    <Button type="submit" variant="gold" className="h-11 w-full" disabled={loading}>
                                        {loading ? 'Signing in...' : 'Sign in with Email'}
                                    </Button>
                                </form>

                                {/* Divider */}
                                <div className="relative my-6">
                                    <div className="absolute inset-0 flex items-center">
                                        <span className="w-full border-t border-border" />
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-card px-3 font-medium text-muted-foreground">Or continue with</span>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Google Login */}
                        <Button
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            variant={isDev ? 'outline' : 'gold'}
                            className="h-11 w-full font-medium"
                        >
                            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    fill="#4285F4"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            {loading ? 'Signing in...' : 'Sign in with Google'}
                        </Button>

                        <div className="rounded-lg border border-primary/25 bg-accent/50 p-3 text-center">
                            <p className="text-xs font-medium text-accent-foreground">Sign in with your organization account</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
