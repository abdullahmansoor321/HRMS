// File: supabase/functions/attendance-check-out/index.ts
// FIXED: Store timestamps as PKT (local time) without UTC conversion
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

const PAKISTAN_TZ_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5

// Get current time in PKT as a string (YYYY-MM-DD HH:MM:SS)
function getCurrentPKTTime(): { dateStr: string; timeStr: string; fullStr: string } {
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
  
  return { dateStr, timeStr, fullStr };
}

// Get day boundaries for PKT date
function getDayBoundaries(dateStr: string) {
  return {
    start: `${dateStr}T00:00:00`,
    end: `${dateStr}T23:59:59.999`
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const supabaseUserClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await supabaseUserClient.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const { data: employee } = await supabaseAdmin
      .from('Employees')
      .select('employee_id')
      .eq('email', user.email)
      .single();
    if (!employee) {
      return new Response(
        JSON.stringify({ error: 'Employee profile not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Get current PKT time
    const { dateStr, fullStr: pktTimestamp } = getCurrentPKTTime();
    const { start: dayStart, end: dayEnd } = getDayBoundaries(dateStr);

    // Check if checked in today
    const { data: lastEvent } = await supabaseAdmin
      .from('AttendanceEvents')
      .select('event_type')
      .eq('employee_id', employee.employee_id)
      .gte('event_timestamp', dayStart)
      .lte('event_timestamp', dayEnd)
      .order('event_timestamp', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!lastEvent || lastEvent.event_type === 'CHECK_OUT') {
      return new Response(
        JSON.stringify({ error: 'Must check in before checking out.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Store PKT time (no UTC conversion)
    const { error: insertError } = await supabaseUserClient
      .from('AttendanceEvents')
      .insert({
        employee_id: employee.employee_id,
        event_timestamp: pktTimestamp,
        event_type: 'CHECK_OUT'
      });

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({
        message: 'Checked out successfully',
        timestamp: pktTimestamp,
        date: dateStr
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
