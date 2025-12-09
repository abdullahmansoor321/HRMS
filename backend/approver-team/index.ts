// File: supabase/functions/approver-team/index.ts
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

    // SECURITY: Check if user has Approver role
    const { data: isApprover } = await supabaseClient.rpc('is_approver');
    const { data: isAdmin } = await supabaseClient.rpc('is_admin');

    if (!isApprover && !isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Access denied. Approver role required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Fetch team members using explicit FK constraint name
    const { data: team, error: teamError } = await supabaseClient
      .from('EmployeeReportingStructure')
      .select(`
        employee:Employees!EmployeeReportingStructure_employee_id_fkey(
          employee_id,
          name,
          email,
          JobTitles ( title_name )
        ),
        relationship:ReportingRelationshipTypes!inner ( used_for_attendance )
      `)
      .eq('reports_to_employee_id', approver.employee_id)
      .eq('relationship.used_for_attendance', true);

    if (teamError) throw teamError;

    const teamMembers = team.map((item: any) => ({
      employee_id: item.employee.employee_id,
      name: item.employee.name,
      email: item.employee.email,
      job_title: item.employee.JobTitles?.title_name || null
    }));

    return new Response(JSON.stringify(teamMembers), {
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
