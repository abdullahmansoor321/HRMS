// File: supabase/functions/attendance-check-in/index.ts
// FIXED: Store timestamps in PKT (Pakistan Standard Time) format
// The database uses 'timestamp without time zone' and expects PKT times
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

// Convert UTC to PKT timestamp string (for storage)
function toPKTTimestamp(utcDate: Date): string {
  // PKT is UTC+5
  const pktTime = new Date(utcDate.getTime() + 5 * 60 * 60 * 1000);
  // Format as 'YYYY-MM-DD HH:MM:SS.mmm' without timezone
  return pktTime.toISOString().replace('T', ' ').replace('Z', '');
}

// Get today's date in PKT
function getTodayPKT(): string {
  const now = new Date();
  const pktTime = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  return pktTime.toISOString().split('T')[0];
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

    // Get today's date boundaries in PKT
    const todayPKT = getTodayPKT();
    const dayStart = `${todayPKT} 00:00:00`;
    const dayEnd = `${todayPKT} 23:59:59.999`;

    // Check if already checked in today
    const { data: lastEvent } = await supabaseAdmin
      .from('AttendanceEvents')
      .select('event_type')
      .eq('employee_id', employee.employee_id)
      .gte('event_timestamp', dayStart)
      .lte('event_timestamp', dayEnd)
      .order('event_timestamp', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastEvent?.event_type === 'CHECK_IN') {
      return new Response(
        JSON.stringify({ error: 'Already checked in. Please check out first.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Get current time in PKT format for storage
    const nowUTC = new Date();
    const pktTimestamp = toPKTTimestamp(nowUTC);

    // Insert with PKT timestamp
    const { error: insertError } = await supabaseAdmin
      .from('AttendanceEvents')
      .insert({
        employee_id: employee.employee_id,
        event_timestamp: pktTimestamp,
        event_type: 'CHECK_IN'
      });

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({
        message: 'Checked in successfully',
        timestamp: pktTimestamp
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
