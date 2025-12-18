'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLocationAccess } from '@/hooks/useLocationAccess'

export default function LoginPage() {
    const [loading, setLoading] = useState(false)
    const [verifyingLocation, setVerifyingLocation] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const router = useRouter()
    const supabase = createClient()
    const isDev = process.env.NODE_ENV === 'development'
    const { verifyAccess } = useLocationAccess()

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

            // Verify location before proceeding with email login
            setVerifyingLocation(true)
            const verification = await verifyAccess()
            setVerifyingLocation(false)

            if (!verification.allowed) {
                setError(verification.reason)
                setLoading(false)
                return
            }

            console.log(`[Login] Location verified via ${verification.method}`)

            // Proceed with email login after verification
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

            // Verify location before proceeding with Google OAuth
            setVerifyingLocation(true)
            const verification = await verifyAccess()
            setVerifyingLocation(false)

            if (!verification.allowed) {
                setError(verification.reason)
                setLoading(false)
                return
            }

            console.log(`[Login] Location verified via ${verification.method}`)

            // Proceed with Google OAuth after verification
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
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
            <div className="bg-white px-8 py-10 rounded-xl shadow-xl max-w-md w-full mx-4">
                <div className="text-center mb-8">
                    {/* Logo */}
                    <div className="flex justify-center mb-6">
                        <svg width="160" height="45" viewBox="0 0 131 37" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M34.3857 28.7363V0.44043H65.3545L71.3779 12.1299L77.4004 0.44043H88.5195L76.0469 19.8984V36.1494H66.6738V19.7207L60.8291 10.3115C60.8291 10.3115 60.9927 10.9249 60.8291 12.8418C60.1163 21.181 52.8457 21.7158 52.8457 21.7158L62.6465 36.1494H51.7051L43.5439 22.2148V36.1494H0.101562L12.3125 0.44043H24.6787L34.3857 28.7363ZM13.252 26.8125H23.0879L18.2773 10.1699L13.252 26.8125ZM43.5088 17.3691H46.3594C49.1747 17.3691 51.4559 16.0147 51.4561 12.665C51.4561 9.31512 49.0322 7.99609 46.3594 7.99609H43.5088V17.3691Z" fill="#6366f1"/>
                            <path d="M13.2521 26.812H33.6714L37.0231 36.0778L10.2031 36.15L13.2521 26.812Z" fill="url(#paint0_linear_login)"/>
                            <path d="M114.727 36.1516V13.2471H118.962V22.0951C119.841 20.338 121.483 19.4595 123.889 19.4595C125.06 19.4595 126.116 19.7314 127.058 20.2753C127.999 20.8191 128.741 21.5931 129.285 22.5971C129.829 23.6012 130.101 24.7934 130.101 26.174V36.1516H125.865V27.2094C125.865 25.787 125.541 24.7621 124.893 24.1345C124.244 23.4861 123.397 23.1619 122.351 23.1619C121.452 23.1619 120.657 23.4861 119.966 24.1345C119.297 24.7621 118.962 25.787 118.962 27.2094V36.1516H114.727Z" fill="#374151"/>
                            <path d="M106.053 36.5592C104.882 36.5592 103.784 36.3396 102.759 35.9003C101.755 35.4611 100.866 34.8545 100.092 34.0805C99.3179 33.2857 98.7113 32.3758 98.2721 31.3508C97.8537 30.3049 97.6445 29.1859 97.6445 27.9936C97.6445 26.4039 98.0106 24.971 98.7427 23.6951C99.4957 22.3982 100.521 21.3628 101.818 20.5888C103.135 19.8149 104.621 19.4279 106.273 19.4279C107.758 19.407 109.087 19.6685 110.258 20.2123C111.429 20.7562 112.36 21.5092 113.05 22.4714L109.787 25.1384C109.411 24.5736 108.919 24.1239 108.313 23.7892C107.727 23.4545 107.068 23.2872 106.336 23.2872C105.436 23.2872 104.652 23.5068 103.983 23.9461C103.313 24.3644 102.79 24.9292 102.414 25.6404C102.058 26.3516 101.88 27.136 101.88 27.9936C101.88 28.8303 102.069 29.6147 102.445 30.3468C102.843 31.058 103.376 31.6332 104.045 32.0725C104.736 32.4908 105.531 32.7 106.43 32.7C107.246 32.7 107.936 32.5222 108.501 32.1666C109.066 31.7901 109.557 31.3194 109.976 30.7547L113.05 33.4216C112.276 34.4047 111.314 35.1787 110.164 35.7434C109.034 36.2873 107.664 36.5592 106.053 36.5592Z" fill="#374151"/>
                            <path d="M88.3426 36.56C86.6692 36.56 85.1945 36.173 83.9185 35.3991C82.6426 34.6252 81.649 33.6002 80.9378 32.3242C80.2475 31.0274 79.9023 29.5945 79.9023 28.0257C79.9023 26.4569 80.2684 25.0241 81.0005 23.7272C81.7326 22.4094 82.7262 21.3636 83.9813 20.5896C85.2573 19.8157 86.7111 19.4287 88.3426 19.4287C89.9742 19.4287 91.4071 19.8157 92.6412 20.5896C93.8963 21.3636 94.869 22.4094 95.5593 23.7272C96.2705 25.0241 96.6261 26.4569 96.6261 28.0257C96.6261 28.2558 96.6156 28.4964 96.5947 28.7474C96.5738 28.9984 96.5424 29.2599 96.5006 29.5318H84.2951C84.5252 30.494 84.9853 31.2784 85.6756 31.885C86.3868 32.4916 87.2758 32.7949 88.3426 32.7949C89.263 32.7949 90.0579 32.5857 90.7273 32.1674C91.4175 31.749 91.9509 31.2261 92.3275 30.5986L95.622 33.0773C94.9736 34.1022 94.0009 34.9389 92.704 35.5874C91.4071 36.2358 89.9533 36.56 88.3426 36.56ZM88.2799 23.0683C87.2758 23.0683 86.4182 23.3716 85.707 23.9782C84.9958 24.5848 84.5252 25.3797 84.2951 26.3628H92.3588C92.1287 25.4634 91.6476 24.6894 90.9155 24.041C90.2043 23.3925 89.3258 23.0683 88.2799 23.0683Z" fill="#374151"/>
                            <path d="M76.8458 36.1518C75.2351 36.1518 74.001 35.7544 73.1433 34.9595C72.2857 34.1647 71.8569 32.8782 71.8569 31.1003V23.4445H69.5664V19.8363H71.8569V16.5418L76.0927 16.1025V19.8363H79.5442V23.4445H76.0927V30.8806C76.0927 31.8847 76.532 32.3867 77.4105 32.3867H79.1676V36.1518H76.8458Z" fill="#374151"/>
                            <defs>
                                <linearGradient id="paint0_linear_login" x1="24.7636" y1="31.5874" x2="9.93815" y2="31.5874" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#818cf8"/>
                                    <stop offset="1" stopColor="#6366f1"/>
                                </linearGradient>
                            </defs>
                        </svg>
                    </div>
                    <p className="text-gray-500 text-sm">Attendance Management System</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                        <p className="text-sm text-red-600">{error}</p>
                    </div>
                )}

                <div className="space-y-5">
                        {isDev && (
                        <>
                            {/* Email/Password Form */}
                            <form onSubmit={handleEmailLogin} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="your.email@arytech.com"
                                        required
                                        disabled={loading}
                                        className="h-11"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">Password</Label>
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
                                <Button type="submit" className="w-full h-11 bg-gray-900 hover:bg-gray-800 text-white font-medium" disabled={loading}>
                                    {loading ? 'Signing in...' : 'Sign in with Email'}
                                </Button>
                            </form>

                            {/* Divider */}
                            <div className="relative my-6">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t border-gray-200" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-white px-3 text-gray-400 font-medium">Or continue with</span>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Location Verification Status */}
                    {verifyingLocation && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-blue-400 border-t-blue-600 rounded-full animate-spin" />
                            <p className="text-sm text-blue-600">Verifying your location...</p>
                        </div>
                    )}

                    {/* Google Login Button */}
                    <Button
                        onClick={handleGoogleLogin}
                        disabled={loading || verifyingLocation}
                        variant="outline"
                        className="w-full h-11 border-gray-300 hover:bg-gray-50 font-medium"
                    >
                        {verifyingLocation ? (
                            <span className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
                                Verifying Location...
                            </span>
                        ) : loading ? (
                            'Signing in...'
                        ) : (
                            <span className="flex items-center gap-2">
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                                Sign in with Google
                            </span>
                        )}
                    </Button>
                </div>

                <div className="mt-8 text-center">
                    <p className="text-xs text-gray-400">Use your @arytech.com credentials to sign in</p>
                </div>
            </div>
        </div>
    )
}
