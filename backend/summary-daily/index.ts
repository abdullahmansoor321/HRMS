// File: supabase/functions/summary-daily/index.ts
// v32: Remove non-existent Leave table query - LEAVE is inferred from no attendance
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

function getDayBoundaries(date: string) {
  const start = `${date}T00:00:00`;
  const end = `${date}T23:59:59.999`;
  return { start, end };
}

function getCoreHours(date: string, coreStartTime: string | null, coreEndTime: string | null) {
  if (!coreStartTime || !coreEndTime) {
    return null;
  }
  const [startHour, startMin] = coreStartTime.split(':').map(Number);
  const [endHour, endMin] = coreEndTime.split(':').map(Number);
  const coreStart = new Date(`${date}T${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}:00`);
  const coreEnd = new Date(`${date}T${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}:00`);
  return { start: coreStart, end: coreEnd };
}

function roundTo(num: number, decimals: number) {
  return parseFloat(num.toFixed(decimals));
}

function calculateWorkedTime(events: any[], nowPKT: Date, dateStr: string, isToday: boolean) {
  let totalMs = 0;
  let lastCheckIn: Date | null = null;

  // Sort events: primary by timestamp, secondary by type (CHECK_OUT before CHECK_IN for same timestamp)
  const sortedEvents = [...events].sort((a, b) => {
    const timeCompare = new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime();
    if (timeCompare !== 0) return timeCompare;
    if (a.event_type === 'CHECK_OUT' && b.event_type === 'CHECK_IN') return -1;
    if (a.event_type === 'CHECK_IN' && b.event_type === 'CHECK_OUT') return 1;
    return 0;
  });

  for (const event of sortedEvents) {
    const eventTime = new Date(event.event_timestamp);
    if (event.event_type === 'CHECK_IN') {
      lastCheckIn = eventTime;
    } else if (event.event_type === 'CHECK_OUT' && lastCheckIn) {
      totalMs += eventTime.getTime() - lastCheckIn.getTime();
      lastCheckIn = null;
    }
  }
  // Handle ongoing session (CHECK_IN without CHECK_OUT)
  if (lastCheckIn) {
    if (isToday) {
      // Today: count time until current moment (real-time)
      totalMs += nowPKT.getTime() - lastCheckIn.getTime();
    }
    // Past days: incomplete session contributes 0 hours
  }
  return totalMs;
}

// Calculate presence during a specific time window (can be partial)
function calculatePresenceInWindow(events: any[], windowStart: Date, windowEnd: Date, nowPKT: Date, isToday: boolean) {
  let totalMs = 0;
  let lastCheckIn: Date | null = null;

  // Use the earlier of windowEnd or current time as the effective end
  const effectiveEnd = new Date(Math.min(windowEnd.getTime(), nowPKT.getTime()));

  // Sort events: primary by timestamp, secondary by type (CHECK_OUT before CHECK_IN for same timestamp)
  const sortedEvents = [...events].sort((a, b) => {
    const timeCompare = new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime();
    if (timeCompare !== 0) return timeCompare;
    if (a.event_type === 'CHECK_OUT' && b.event_type === 'CHECK_IN') return -1;
    if (a.event_type === 'CHECK_IN' && b.event_type === 'CHECK_OUT') return 1;
    return 0;
  });

  for (const event of sortedEvents) {
    const eventTime = new Date(event.event_timestamp);
    if (event.event_type === 'CHECK_IN') {
      lastCheckIn = eventTime;
    } else if (event.event_type === 'CHECK_OUT' && lastCheckIn) {
      const presenceStart = new Date(Math.max(lastCheckIn.getTime(), windowStart.getTime()));
      const presenceEnd = new Date(Math.min(eventTime.getTime(), effectiveEnd.getTime()));
      if (presenceEnd > presenceStart) {
        totalMs += presenceEnd.getTime() - presenceStart.getTime();
      }
      lastCheckIn = null;
    }
  }

  // Handle ongoing session - only count for today
  if (lastCheckIn && isToday) {
    const presenceStart = new Date(Math.max(lastCheckIn.getTime(), windowStart.getTime()));
    const presenceEnd = effectiveEnd;
    if (presenceEnd > presenceStart) {
      totalMs += presenceEnd.getTime() - presenceStart.getTime();
    }
  }
  // Past days: incomplete session contributes 0 hours to core presence

  return totalMs;
}

function buildSessions(events: any[], nowPKT: Date, dateStr: string, isToday: boolean) {
  const sessions: any[] = [];
  let lastCheckIn: any = null;

  // Sort events: primary by timestamp, secondary by type (CHECK_OUT before CHECK_IN for same timestamp)
  // This ensures proper pairing when a session ends at the same time another begins
  const sortedEvents = [...events].sort((a, b) => {
    const timeCompare = new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime();
    if (timeCompare !== 0) return timeCompare;
    // Same timestamp: CHECK_OUT should come before CHECK_IN
    if (a.event_type === 'CHECK_OUT' && b.event_type === 'CHECK_IN') return -1;
    if (a.event_type === 'CHECK_IN' && b.event_type === 'CHECK_OUT') return 1;
    return 0;
  });

  for (const event of sortedEvents) {
    if (event.event_type === 'CHECK_IN') {
      if (lastCheckIn) {
        sessions.push({
          check_in: lastCheckIn.event_timestamp,
          check_out: null,
          hours: null,
          is_orphan: true
        });
      }
      lastCheckIn = event;
    } else if (event.event_type === 'CHECK_OUT' && lastCheckIn) {
      const inTs = lastCheckIn.event_timestamp;
      const outTs = event.event_timestamp;
      const hours = (new Date(outTs).getTime() - new Date(inTs).getTime()) / (1000 * 60 * 60);
      sessions.push({ check_in: inTs, check_out: outTs, hours: roundTo(hours, 2), is_orphan: false });
      lastCheckIn = null;
    }
  }
  if (lastCheckIn) {
    const inTs = lastCheckIn.event_timestamp;
    if (isToday) {
      // Today: calculate hours until current time (real-time)
      const hours = (nowPKT.getTime() - new Date(inTs).getTime()) / (1000 * 60 * 60);
      sessions.push({
        check_in: inTs,
        check_out: null,
        hours: roundTo(hours, 2),
        is_orphan: false,
        is_ongoing: true
      });
    } else {
      // Past day: incomplete session = 0 hours
      sessions.push({
        check_in: inTs,
        check_out: null,
        hours: 0,
        is_orphan: false,
        is_ongoing: false,
        is_incomplete: true
      });
    }
  }
  return sessions;
}

function isWeekend(dateStr: string): boolean {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayOfWeek = date.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

// Get current time in PKT (UTC+5)
function getNowPKT(): Date {
  const now = new Date();
  return new Date(now.getTime() + (5 * 60 * 60 * 1000));
}

// Get today's date string in PKT
function getTodayPKT(): string {
  const nowPKT = getNowPKT();
  const year = nowPKT.getFullYear();
  const month = String(nowPKT.getMonth() + 1).padStart(2, '0');
  const day = String(nowPKT.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateDailySummary(
  events: any[],
  policy: any,
  date: string,
  exceptionType: string | null
) {
  const hasCoreHours = policy.core_hours_start && policy.core_hours_end;
  const isWeekendDay = isWeekend(date);
  const nowPKT = getNowPKT();
  const todayPKT = getTodayPKT();
  const isToday = date === todayPKT;

  const sessions = buildSessions(events, nowPKT, date, isToday);
  const worked_ms = calculateWorkedTime(events, nowPKT, date, isToday);
  const worked_hours = roundTo(worked_ms / (1000 * 60 * 60), 2);

  const first_check_in = events.find((e: any) => e.event_type === 'CHECK_IN')?.event_timestamp || null;
  const last_check_out = events.filter((e: any) => e.event_type === 'CHECK_OUT').pop()?.event_timestamp || null;

  const hasOrphanCheckIn = sessions.some((s: any) => s.is_orphan);
  const hasOngoingSession = sessions.some((s: any) => s.is_ongoing);

  // Core hours calculation with progressive real-time awareness
  let coreWindowMs = 0;
  let coreElapsedMs = 0;
  let corePresenceMs = 0;
  let coreHoursStatus: 'not_started' | 'in_progress' | 'completed' | 'not_applicable' = 'not_applicable';
  let coreHoursInfo: { start: string; end: string } | null = null;

  if (hasCoreHours) {
    const coreHours = getCoreHours(date, policy.core_hours_start, policy.core_hours_end);
    if (coreHours) {
      coreWindowMs = coreHours.end.getTime() - coreHours.start.getTime();
      coreHoursInfo = {
        start: policy.core_hours_start,
        end: policy.core_hours_end
      };

      // Determine core hours status and elapsed time based on current time
      if (nowPKT < coreHours.start) {
        coreHoursStatus = 'not_started';
        coreElapsedMs = 0;
        corePresenceMs = 0;
      } else if (nowPKT >= coreHours.start && nowPKT < coreHours.end) {
        coreHoursStatus = 'in_progress';
        // Only count elapsed time from core start to now
        coreElapsedMs = nowPKT.getTime() - coreHours.start.getTime();
        // Calculate presence during the elapsed portion of core hours
        corePresenceMs = calculatePresenceInWindow(events, coreHours.start, coreHours.end, nowPKT, isToday);
      } else {
        coreHoursStatus = 'completed';
        coreElapsedMs = coreWindowMs;
        // Calculate presence during full core hours window
        corePresenceMs = calculatePresenceInWindow(events, coreHours.start, coreHours.end, coreHours.end, isToday);
      }
    }
  }

  let status = 'OK';
  let baseRequired = 0;
  let effectiveRequired = 0;
  let coreAbsenceHours = 0;
  let penaltyHours = 0;
  let violationHours = 0;
  let notes: string | null = null;
  let effectiveExceptionType: string | null = exceptionType || null;

  // LEAVE detection: No check-in AND no check-out
  if (events.length === 0 && !exceptionType && !isWeekendDay) {
    status = 'LEAVE';
    effectiveExceptionType = 'LEAVE';
    baseRequired = 0;
    effectiveRequired = 0;
    coreAbsenceHours = 0;
    penaltyHours = 0;
    violationHours = 0;
    notes = 'No Attendance (Leave)';
  }
  else if (exceptionType && ['HOLIDAY', 'WEEKEND', 'OFF_DAY'].includes(exceptionType)) {
    status = 'EXCEPTION_DAY';
    baseRequired = 0;
    effectiveRequired = 0;
    coreAbsenceHours = 0;
    penaltyHours = 0;
    violationHours = 0;
    notes = exceptionType;
  }
  else if (isWeekendDay) {
    status = 'WEEKEND';
    effectiveExceptionType = 'WEEKEND';
    baseRequired = 0;
    effectiveRequired = 0;
    coreAbsenceHours = 0;
    penaltyHours = 0;
    violationHours = 0;
    notes = 'Weekend';
  }
  else if (exceptionType === 'HALF_DAY') {
    effectiveExceptionType = 'HALF_DAY';

    if (events.length === 0) {
      status = 'NO_ATTENDANCE';
      baseRequired = roundTo(parseFloat(policy.base_required_hours) / 2, 2);
      effectiveRequired = baseRequired;
      coreAbsenceHours = 0;
      penaltyHours = 0;
      violationHours = 0;
      notes = 'Half Day - No Attendance';
    } else {
      baseRequired = roundTo(parseFloat(policy.base_required_hours) / 2, 2);
      coreAbsenceHours = 0;
      penaltyHours = 0;
      effectiveRequired = baseRequired;
      violationHours = roundTo(Math.max(0, effectiveRequired - worked_hours), 2);
      notes = 'Half Day';

      if (violationHours > 0) {
        status = 'VIOLATION';
      }
    }
  }
  else if (events.length === 0) {
    status = 'NO_ATTENDANCE';
    baseRequired = roundTo(parseFloat(policy.base_required_hours), 2);
    effectiveRequired = baseRequired;
    coreAbsenceHours = 0;
    penaltyHours = 0;
    violationHours = 0;
    notes = 'No Attendance';
  }
  else {
    // Regular working day with attendance - progressive penalty calculation
    baseRequired = roundTo(parseFloat(policy.base_required_hours), 2);

    if (hasCoreHours && coreElapsedMs > 0) {
      // Calculate absence based on elapsed core time (progressive during in_progress, full after completed)
      coreAbsenceHours = roundTo(Math.max(0, (coreElapsedMs - corePresenceMs) / (1000 * 60 * 60)), 2);
      penaltyHours = roundTo(Math.max(0, coreAbsenceHours / 2), 2);
    } else {
      // Core hours haven't started yet - no penalty
      coreAbsenceHours = 0;
      penaltyHours = 0;
    }

    effectiveRequired = roundTo(baseRequired + penaltyHours, 2);
    violationHours = roundTo(Math.max(0, effectiveRequired - worked_hours), 2);

    if (violationHours > 0) {
      status = 'VIOLATION';
    }
  }

  // Calculate additional context for frontend
  const coreElapsedHours = roundTo(coreElapsedMs / (1000 * 60 * 60), 2);
  const corePresenceHours = roundTo(corePresenceMs / (1000 * 60 * 60), 2);
  const coreWindowHours = roundTo(coreWindowMs / (1000 * 60 * 60), 2);

  return {
    date,
    worked_hours,
    core_absence_hours: coreAbsenceHours,
    penalty_hours: penaltyHours,
    base_required_hours: baseRequired,
    effective_required_hours: effectiveRequired,
    violation_hours: violationHours,
    first_check_in,
    last_check_out,
    sessions,
    status,
    exception_type: effectiveExceptionType,
    notes,
    has_orphan_checkin: hasOrphanCheckIn,
    is_ongoing_session: hasOngoingSession,
    server_timestamp: nowPKT.toISOString(),
    // Core hours context for frontend
    core_hours_status: coreHoursStatus,
    core_hours_info: coreHoursInfo,
    core_window_hours: coreWindowHours,
    core_elapsed_hours: coreElapsedHours,
    core_presence_hours: corePresenceHours
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const date = body.date;
    const targetEmployeeId = body.employee_id || body.employeeId;

    if (!date || !targetEmployeeId) {
      return new Response(
        JSON.stringify({ error: 'date and employee_id required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: requester } = await adminClient
      .from('Employees')
      .select('employee_id')
      .eq('email', user.email)
      .single();

    const requesterId = requester?.employee_id;
    const isSelf = requesterId === targetEmployeeId;

    const { data: allRoles } = await adminClient
      .from('EmployeeRoles')
      .select('role_id, Roles!inner(role_name)')
      .eq('employee_id', requesterId);

    const isAdmin = allRoles?.some((r: any) => r.Roles?.role_name === 'Admin') || false;

    const { data: reportingRelation } = await adminClient
      .from('EmployeeReportingStructure')
      .select('structure_id, ReportingRelationshipTypes!inner(used_for_attendance)')
      .eq('employee_id', targetEmployeeId)
      .eq('reports_to_employee_id', requesterId);

    const canApprove = reportingRelation?.some((r: any) => r.ReportingRelationshipTypes?.used_for_attendance === true) || false;

    if (!isSelf && !isAdmin && !canApprove) {
      return new Response(
        JSON.stringify({ error: 'You can only view attendance data for your direct reports' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    const { data: policyData } = await adminClient
      .rpc('get_employee_policy_for_date', {
        p_employee_id: targetEmployeeId,
        p_date: date
      });

    const policy = policyData?.[0];

    if (!policy) {
      return new Response(
        JSON.stringify({ error: 'No policy found for employee on this date' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    const { start, end } = getDayBoundaries(date);
    const { data: events } = await adminClient
      .from('AttendanceEvents')
      .select('event_timestamp, event_type')
      .eq('employee_id', targetEmployeeId)
      .gte('event_timestamp', start)
      .lte('event_timestamp', end)
      .order('event_timestamp');

    const { data: exceptionDay } = await adminClient
      .from('ExceptionDays')
      .select('day_type')
      .eq('event_date', date)
      .maybeSingle();

    const summary = calculateDailySummary(
      events || [],
      policy,
      date,
      exceptionDay?.day_type || null
    );

    return new Response(
      JSON.stringify({
        employee_id: targetEmployeeId,
        policy_name: policy.policy_name,
        ...summary
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
