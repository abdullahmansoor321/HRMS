// File: supabase/functions/missing-entry-reject/index.ts
// SECURITY: Require Approver role, proper 403 errors for team restrictions
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { request_id } = await req.json();
    if (!request_id) {
      return new Response(
        JSON.stringify({ error: "Missing 'request_id' in request body." }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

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

    const { data: approver, error: approverErr } = await supabaseAdmin
      .from('Employees')
      .select('employee_id')
      .eq('email', user.email)
      .single();
    if (approverErr) {
      return new Response(
        JSON.stringify({ error: 'Employee profile not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // SECURITY: Check if user has Approver or Admin role first
    const { data: isApprover } = await supabaseUserClient.rpc('is_approver');
    const { data: isAdmin } = await supabaseUserClient.rpc('is_admin');

    if (!isApprover && !isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Access denied. Approver role required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Fetch the request
    const { data: request, error: requestErr } = await supabaseAdmin
      .from('MissingEntryRequests')
      .select('employee_id, status')
      .eq('request_id', request_id)
      .single();
    if (requestErr) {
      return new Response(
        JSON.stringify({ error: 'Missing entry request not found.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    if (request.status !== 'PENDING') {
      return new Response(
        JSON.stringify({ error: `Request has already been ${request.status.toLowerCase()}.` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // SECURITY: Check can_approve_for (team membership) - returns 403 if not direct report
    const { data: canApprove, error: checkErr } = await supabaseUserClient.rpc('can_approve_for', {
      target_employee_id: request.employee_id
    });

    if (checkErr || !canApprove) {
      return new Response(
        JSON.stringify({ error: 'You can only reject requests from your direct reports' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Update the request status to 'REJECTED'
    const { error: updateErr } = await supabaseAdmin
      .from('MissingEntryRequests')
      .update({
        status: 'REJECTED',
        reviewed_by_employee_id: approver.employee_id,
        reviewed_at: new Date().toISOString()
      })
      .eq('request_id', request_id);

    if (updateErr) throw new Error(`Failed to update request: ${updateErr.message}`);

    return new Response(
      JSON.stringify({ success: true, message: `Request ${request_id} has been rejected.` }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
