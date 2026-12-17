// File: supabase/functions/approver-requests/index.ts
// SECURITY: Require Approver role, return 403 with descriptive message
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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const { data: approver, error: approverError } = await supabaseClient
      .from('Employees')
      .select('employee_id')
      .eq('email', user.email)
      .single();
    if (approverError) {
      return new Response(
        JSON.stringify({ error: 'Employee profile not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // SECURITY: Check if user has Approver or Admin role
    const { data: isApprover } = await supabaseClient.rpc('is_approver');
    const { data: isAdmin } = await supabaseClient.rpc('is_admin');

    if (!isApprover && !isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Access denied. Approver role required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Get employees to fetch requests for
    // Admins see ALL employees, Approvers see only direct reports
    let teamEmployeeIds: any[] = [];

    if (isAdmin) {
      // Admins: fetch all employees
      const { data: allEmployees, error: allEmployeesError } = await supabaseClient
        .from('Employees')
        .select('employee_id');

      if (allEmployeesError) throw allEmployeesError;
      teamEmployeeIds = allEmployees.map((e: any) => e.employee_id);
    } else {
      // Approvers: fetch only direct reports with attendance relationship
      const { data: teamRelations, error: teamError } = await supabaseClient
        .from('EmployeeReportingStructure')
        .select('employee_id, relationship:ReportingRelationshipTypes!inner(used_for_attendance)')
        .eq('reports_to_employee_id', approver.employee_id)
        .eq('relationship.used_for_attendance', true);

      if (teamError) throw teamError;
      teamEmployeeIds = teamRelations.map((r: any) => r.employee_id);
    }

    // If no employees found, return empty
    if (!teamEmployeeIds || teamEmployeeIds.length === 0) {
      return new Response(JSON.stringify([]), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    }

    // Fetch pending requests from team members
    const { data: requests, error: requestsError } = await supabaseClient
      .from('MissingEntryRequests')
      .select(`*,
         employee:Employees!MissingEntryRequests_employee_id_fkey (name, email)`)
      .in('employee_id', teamEmployeeIds)
      .eq('status', 'PENDING')
      .order('created_at', { ascending: true });

    if (requestsError) throw requestsError;

    return new Response(JSON.stringify(requests), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
