// File: supabase/functions/auth-me/index.ts (IMPROVED VERSION)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
        // This handles cases where the JWT is invalid or expired
        return new Response(JSON.stringify({ error: "Unauthorized: Invalid session." }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 401,
        });
    }

    const { data: employeeProfile, error: queryError } = await supabaseClient
      .from('Employees')
      .select(`*, JobTitles (*), Teams (*), EmployeeRoles(Roles(*))`)
      .eq('email', user.email)
      .single();

    // --- THE FIX IS HERE ---
    // We now check for a specific error code that indicates no rows were found.
    if (queryError) {
        if (queryError.code === 'PGRST116') {
            // PGRST116 is the PostgREST code for "query returned no rows"
            return new Response(JSON.stringify({
                error: "User profile not found. The authenticated user does not have a corresponding employee profile in the database."
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 404, // 404 Not Found is the correct semantic code for this
            });
        }
        // If it's a different error, throw it to be caught by the general catch block
        throw queryError;
    }
    // --- END OF FIX ---

    const formattedProfile = {
      ...employeeProfile,
      roles: employeeProfile.EmployeeRoles.map((r) => r.Roles.role_name),
    };
    delete formattedProfile.EmployeeRoles;

    return new Response(JSON.stringify(formattedProfile), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500, // Use 500 for unexpected server errors
    });
  }
});
