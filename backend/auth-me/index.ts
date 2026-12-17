// File: supabase/functions/auth-me/index.ts
// Includes current PKT time for frontend to use

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PAKISTAN_TZ_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5

// Get current time in PKT as a string (YYYY-MM-DD HH:MM:SS)
function getCurrentPKTTime(): { dateStr: string; timeStr: string; fullStr: string; isoStr: string } {
  const nowUTC = new Date();
  const nowPKT = new Date(nowUTC.getTime() + PAKISTAN_TZ_OFFSET_MS);
  
  const year = nowPKT.getUTCFullYear();
  const month = String(nowPKT.getUTCMonth() + 1).padStart(2, '0');
  const day = String(nowPKT.getUTCDate()).padStart(2, '0');
  const hours = String(nowPKT.getUTCHours()).padStart(2, '0');
  const minutes = String(nowPKT.getUTCMinutes()).padStart(2, '0');
  const seconds = String(nowPKT.getUTCSeconds()).padStart(2, '0');
  
  const dateStr = `${year}-${month}-${day}`;
  const timeStr = `${hours}:${minutes}:${seconds}`;
  const fullStr = `${dateStr} ${timeStr}`;
  const isoStr = `${dateStr}T${timeStr}+05:00`;
  
  return { dateStr, timeStr, fullStr, isoStr };
}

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

    // Check for specific error code that indicates no rows were found.
    if (queryError) {
        if (queryError.code === 'PGRST116') {
            // PGRST116 is the PostgREST code for "query returned no rows"
            return new Response(JSON.stringify({
                error: "User profile not found. The authenticated user does not have a corresponding employee profile in the database."
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 404,
            });
        }
        // If it's a different error, throw it to be caught by the general catch block
        throw queryError;
    }

    const formattedProfile = {
      ...employeeProfile,
      roles: employeeProfile.EmployeeRoles.map((r: any) => r.Roles.role_name),
    };
    delete formattedProfile.EmployeeRoles;

    // Fallback: If employee has no roles assigned, default to "Employee" role
    if (!formattedProfile.roles || formattedProfile.roles.length === 0) {
      formattedProfile.roles = ['Employee'];
    }

    // Get current PKT time and include in response
    const pktTime = getCurrentPKTTime();

    return new Response(JSON.stringify({
      ...formattedProfile,
      serverDateTime: pktTime.fullStr,        // "YYYY-MM-DD HH:MM:SS"
      serverDate: pktTime.dateStr,             // "YYYY-MM-DD"
      serverTime: pktTime.timeStr,             // "HH:MM:SS"
      serverTimeISO: pktTime.isoStr            // "YYYY-MM-DDTHH:MM:SS+05:00"
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});