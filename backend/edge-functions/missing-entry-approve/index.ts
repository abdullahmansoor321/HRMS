// File: supabase/functions/missing-entry-approve/index.ts
// FIXED v9: proposed_time comes in PKT format "YYYY-MM-DD HH:MM:SS" from frontend
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

// Get day boundaries for conflict detection
function getDayBoundaries(dateStr: string): { start: string; end: string } {
  return {
    start: `${dateStr} 00:00:00`,
    end: `${dateStr} 23:59:59.999`
  };
}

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

    // Check if user has Approver or Admin role
    const { data: hasApproverRole } = await supabaseAdmin
      .from('EmployeeRoles')
      .select('role_id, Roles!inner(role_name)')
      .eq('employee_id', approver.employee_id)
      .in('Roles.role_name', ['Admin', 'Approver'])
      .limit(1);

    if (!hasApproverRole || hasApproverRole.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Access denied. Approver role required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Fetch the request
    const { data: request, error: requestErr } = await supabaseAdmin
      .from('MissingEntryRequests')
      .select('*')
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

    // Check can_approve_for - does this employee report to the approver?
    const { data: canApproveResult } = await supabaseAdmin
      .from('EmployeeReportingStructure')
      .select('structure_id')
      .eq('employee_id', request.employee_id)
      .eq('reports_to_employee_id', approver.employee_id)
      .limit(1);

    // Also check if approver is admin (admins can approve anyone)
    const { data: isAdminRole } = await supabaseAdmin
      .from('EmployeeRoles')
      .select('role_id, Roles!inner(role_name)')
      .eq('employee_id', approver.employee_id)
      .eq('Roles.role_name', 'Admin')
      .limit(1);

    const isAdmin = isAdminRole && isAdminRole.length > 0;
    const canApprove = (canApproveResult && canApproveResult.length > 0) || isAdmin;

    if (!canApprove) {
      return new Response(
        JSON.stringify({ error: 'You can only approve requests from your direct reports' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Get day boundaries for conflict detection
    const dateOfEntry = request.date_of_entry; // Format: 'YYYY-MM-DD'
    const { start: dayStart, end: dayEnd } = getDayBoundaries(dateOfEntry);
    
    // proposed_time is already in PKT format: "YYYY-MM-DD HH:MM:SS"
    // Use it directly - no conversion needed
    const proposedTimePKT = request.proposed_time;
    
    console.log('[missing-entry-approve] Processing request:', {
      request_id,
      employee_id: request.employee_id,
      entry_type: request.entry_type,
      date_of_entry: dateOfEntry,
      proposed_time: proposedTimePKT
    });

    const { data: eventBefore } = await supabaseAdmin
      .from('AttendanceEvents')
      .select('event_type')
      .eq('employee_id', request.employee_id)
      .gte('event_timestamp', dayStart)
      .lte('event_timestamp', proposedTimePKT)
      .order('event_timestamp', { ascending: false })
      .limit(1)
      .single();

    const { data: eventAfter } = await supabaseAdmin
      .from('AttendanceEvents')
      .select('event_type')
      .eq('employee_id', request.employee_id)
      .gte('event_timestamp', proposedTimePKT)
      .lte('event_timestamp', dayEnd)
      .order('event_timestamp', { ascending: true })
      .limit(1)
      .single();

    let conflictError = null;

    if (request.entry_type === 'CHECK_IN') {
      if (eventBefore && eventBefore.event_type === 'CHECK_IN') {
        conflictError = 'There is already a CHECK_IN before this time without a CHECK_OUT. Please add a CHECK_OUT first.';
      }
      if (eventAfter && eventAfter.event_type === 'CHECK_IN') {
        conflictError = 'There is already a CHECK_IN after this time. This would create duplicate check-ins.';
      }
    } else {
      // CHECK_OUT
      if (!eventBefore) {
        conflictError = 'Cannot approve CHECK_OUT: No CHECK_IN found for this day. The employee must submit a CHECK_IN request first.';
      } else if (eventBefore.event_type === 'CHECK_OUT') {
        conflictError = 'Cannot approve CHECK_OUT: The previous event is already a CHECK_OUT. A CHECK_IN is needed first.';
      }
      if (eventAfter && eventAfter.event_type === 'CHECK_OUT') {
        conflictError = 'There is already a CHECK_OUT after this time. This would create duplicate check-outs.';
      }
    }

    if (conflictError) {
      return new Response(
        JSON.stringify({ error: conflictError }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 409 }
      );
    }

    // Update request status first
    const { error: updateErr } = await supabaseAdmin
      .from('MissingEntryRequests')
      .update({
        status: 'APPROVED',
        reviewed_by_employee_id: approver.employee_id,
        reviewed_at: new Date().toISOString()
      })
      .eq('request_id', request_id);

    if (updateErr) {
      console.error('[missing-entry-approve] Failed to update request status:', updateErr);
      throw new Error(`Failed to update request: ${updateErr.message}`);
    }
    
    console.log('[missing-entry-approve] Request status updated to APPROVED');

    // Insert attendance event with PKT timestamp
    const { data: insertedEvent, error: insertErr } = await supabaseAdmin
      .from('AttendanceEvents')
      .insert({
        employee_id: request.employee_id,
        event_timestamp: proposedTimePKT,
        event_type: request.entry_type
      })
      .select()
      .single();

    if (insertErr) {
      console.error('[missing-entry-approve] Failed to insert attendance event:', insertErr);
      // Rollback the request status
      await supabaseAdmin
        .from('MissingEntryRequests')
        .update({
          status: 'PENDING',
          reviewed_by_employee_id: null,
          reviewed_at: null
        })
        .eq('request_id', request_id);
      throw new Error(`Failed to create attendance event: ${insertErr.message}`);
    }
    
    console.log('[missing-entry-approve] Attendance event inserted:', insertedEvent);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Request ${request_id} has been approved.`, 
        timestamp: proposedTimePKT,
        event: insertedEvent
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('[missing-entry-approve] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
