import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    // Always redirect to /dashboard which handles role-based routing
    const next = '/dashboard'

    if (code) {
        const supabase = await createClient()
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        
        if (!error && data.session) {
            // Session established successfully - redirect to dashboard
            // The dashboard page will handle role-based routing (admin/approver/employee)
            // same as email login flow
            const forwardedHost = request.headers.get('x-forwarded-host')
            const isLocalEnv = process.env.NODE_ENV === 'development'
            
            if (isLocalEnv) {
                // Local development - use origin directly
                return NextResponse.redirect(`${origin}${next}`)
            } else if (forwardedHost) {
                // Production with proxy - use forwarded host
                return NextResponse.redirect(`https://${forwardedHost}${next}`)
            } else {
                // Fallback to origin
                return NextResponse.redirect(`${origin}${next}`)
            }
        }
        
        // Log error for debugging
        console.error('[Auth Callback] Session exchange error:', error?.message)
    }

    // Return the user to login page with error
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
