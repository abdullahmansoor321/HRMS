// Supabase Edge Function: auth-callback
// Receives OAuth callback `code` and exchanges it for a Supabase session server-side,
// then redirects the user back to the frontend (`/dashboard`).

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || Deno.env.get('NEXT_PUBLIC_SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE')
const FRONTEND_URL = Deno.env.get('FRONTEND_URL') || Deno.env.get('NEXT_PUBLIC_FRONTEND_URL')

export default async (req: Request) => {
  try {
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const redirectTo = FRONTEND_URL || `${url.protocol}//${url.host}`

    if (!code) {
      return Response.redirect(`${redirectTo}/login?error=missing_code`, 302)
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
      return Response.redirect(`${redirectTo}/login?error=server_misconfigured`, 302)
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Exchange code for session server-side
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error || !data?.session) {
      console.error('[edge auth] exchange error', error)
      return Response.redirect(`${redirectTo}/login?error=auth_failed`, 302)
    }

    // Successful exchange. Redirect to dashboard (frontend handles role-based routing).
    return Response.redirect(`${redirectTo}/dashboard`, 302)
  } catch (err) {
    console.error('[edge auth] unexpected error', err)
    return new Response('Internal Server Error', { status: 500 })
  }
}
