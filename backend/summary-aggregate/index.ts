// File: supabase/functions/summary-aggregate/index.ts
// v41: Remove non-existent Leave table query - LEAVE is inferred from no attendance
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
function calculatePresenceInWindow(events: any[], windowStart: Date, windowEnd: Date, effectiveEnd: Date, isToday: boolean) {
  let totalMs = 0;
  let lastCheckIn: Date | null = null;

  const actualEnd = new Date(Math.min(windowEnd.getTime(), effectiveEnd.getTime()));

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
      const presenceEnd = new Date(Math.min(eventTime.getTime(), actualEnd.getTime()));
      if (presenceEnd > presenceStart) {
        totalMs += presenceEnd.getTime() - presenceStart.getTime();
      }
      lastCheckIn = null;
    }
  }

  // Handle ongoing session - only count for today
  if (lastCheckIn && isToday) {
    const presenceStart = new Date(Math.max(lastCheckIn.getTime(), windowStart.getTime()));
    const presenceEnd = actualEnd;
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

function extractDate(timestamp: string): string {
  return timestamp.split(/[T ]/)[0];
}

function isWeekend(dateStr: string): boolean {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayOfWeek = date.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Get current time in PKT (UTC+5)
function getNowPKT(): Date {
  const now = new Date();
  return new Date(now.getTime() + (5 * 60 * 60 * 1000));
}

// Get today's date in PKT
function getTodayPKT(): string {
  const nowPKT = getNowPKT();
  return formatDate(nowPKT);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const startDate = body.startDate || body.start_date;
    const endDate = body.endDate || body.end_date;
    const targetEmployeeId = body.employee_id || body.employeeId;

    if (!startDate || !endDate || !targetEmployeeId) {
      return new Response(
        JSON.stringify({ error: 'start_date, end_date, and employee_id required' }),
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

    // Get all events in the date range
    const { start: firstDayStart } = getDayBoundaries(startDate);
    const { end: lastDayEnd } = getDayBoundaries(endDate);

    const { data: allEvents } = await adminClient
      .from('AttendanceEvents')
      .select('event_timestamp, event_type')
      .eq('employee_id', targetEmployeeId)
      .gte('event_timestamp', firstDayStart)
      .lte('event_timestamp', lastDayEnd)
      .order('event_timestamp');

    const { data: allExceptions } = await adminClient
      .from('ExceptionDays')
      .select('event_date, day_type')
      .gte('event_date', startDate)
      .lte('event_date', endDate);

    const eventsByDate = new Map();
    if (allEvents) {
      for (const event of allEvents) {
        const eventDate = extractDate(event.event_timestamp);
        if (eventDate >= startDate && eventDate <= endDate) {
          if (!eventsByDate.has(eventDate)) eventsByDate.set(eventDate, []);
          eventsByDate.get(eventDate).push(event);
        }
      }
    }

    const exceptionsByDate = new Map((allExceptions || []).map((ex: any) => [ex.event_date, ex.day_type]));

    const nowPKT = getNowPKT();
    const todayPKT = getTodayPKT();

    let totalWorked = 0;
    let totalViolation = 0;
    let totalCompensatory = 0;
    let totalRequired = 0;
    let totalLeaves = 0;
    const days: any[] = [];

    const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
    const currentDate = new Date(startYear, startMonth - 1, startDay);

    const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
    const endDateObj = new Date(endYear, endMonth - 1, endDay);

    while (currentDate <= endDateObj) {
      const dateStr = formatDate(currentDate);
      const events = eventsByDate.get(dateStr) || [];
      const exceptionType = exceptionsByDate.get(dateStr);
      const isWeekendDay = isWeekend(dateStr);
      const isToday = dateStr === todayPKT;

      // Get policy for THIS specific date using the new function
      const { data: policyData } = await adminClient
        .rpc('get_employee_policy_for_date', {
          p_employee_id: targetEmployeeId,
          p_date: dateStr
        });

      const policy = policyData?.[0];

      if (!policy) {
        currentDate.setDate(currentDate.getDate() + 1);
        continue;
      }

      const hasCoreHours = policy.core_hours_start && policy.core_hours_end;

      const sessions = buildSessions(events, nowPKT, dateStr, isToday);
      const worked_ms = calculateWorkedTime(events, nowPKT, dateStr, isToday);
      const worked_hours = roundTo(worked_ms / (1000 * 60 * 60), 2);

      const first_check_in = events.find((e: any) => e.event_type === 'CHECK_IN')?.event_timestamp || null;
      const last_check_out = events.filter((e: any) => e.event_type === 'CHECK_OUT').pop()?.event_timestamp || null;

      const hasOrphanCheckIn = sessions.some((s: any) => s.is_orphan);

      // Core hours calculation with progressive real-time awareness
      let coreWindowMs = 0;
      let coreElapsedMs = 0;
      let corePresenceMs = 0;
      let coreHoursStatus: 'not_started' | 'in_progress' | 'completed' | 'not_applicable' = 'not_applicable';

      if (hasCoreHours) {
        const coreHours = getCoreHours(dateStr, policy.core_hours_start, policy.core_hours_end);
        if (coreHours) {
          coreWindowMs = coreHours.end.getTime() - coreHours.start.getTime();

          if (isToday) {
            // Today: use progressive calculation based on current time
            if (nowPKT < coreHours.start) {
              coreHoursStatus = 'not_started';
              coreElapsedMs = 0;
              corePresenceMs = 0;
            } else if (nowPKT >= coreHours.start && nowPKT < coreHours.end) {
              coreHoursStatus = 'in_progress';
              coreElapsedMs = nowPKT.getTime() - coreHours.start.getTime();
              corePresenceMs = calculatePresenceInWindow(events, coreHours.start, coreHours.end, nowPKT, isToday);
            } else {
              coreHoursStatus = 'completed';
              coreElapsedMs = coreWindowMs;
              corePresenceMs = calculatePresenceInWindow(events, coreHours.start, coreHours.end, coreHours.end, isToday);
            }
          } else {
            // Past days: use full core window calculation
            coreHoursStatus = 'completed';
            coreElapsedMs = coreWindowMs;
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

      // LEAVE detection: No check-in AND no check-out (and not an exception day or weekend)
      if (events.length === 0 && !exceptionType && !isWeekendDay) {
        status = 'LEAVE';
        effectiveExceptionType = 'LEAVE';
        baseRequired = 0;
        effectiveRequired = 0;
        coreAbsenceHours = 0;
        penaltyHours = 0;
        violationHours = 0;
        notes = 'No Attendance (Leave)';
        totalLeaves += 1;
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
          totalLeaves += 0.5;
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
          // Calculate absence based on elapsed core time (progressive for today, full for past days)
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

      // Calculate additional context
      const coreElapsedHours = roundTo(coreElapsedMs / (1000 * 60 * 60), 2);
      const corePresenceHours = roundTo(corePresenceMs / (1000 * 60 * 60), 2);
      const coreWindowHours = roundTo(coreWindowMs / (1000 * 60 * 60), 2);

      days.push({
        date: dateStr,
        first_check_in,
        last_check_out,
        worked_hours,
        core_absence_hours: coreAbsenceHours,
        penalty_hours: penaltyHours,
        base_required_hours: baseRequired,
        effective_required_hours: effectiveRequired,
        violation_hours: violationHours,
        status,
        exception_type: effectiveExceptionType,
        sessions,
        notes,
        has_orphan_checkin: hasOrphanCheckIn,
        policy_name: policy.policy_name,
        // Core hours context
        core_hours_status: coreHoursStatus,
        core_window_hours: coreWindowHours,
        core_elapsed_hours: coreElapsedHours,
        core_presence_hours: corePresenceHours
      });

      totalWorked += worked_hours;

      // Only add to totalRequired if NOT a leave day
      if (status !== 'LEAVE') {
        totalRequired += effectiveRequired;
      }

      if ((exceptionType && ['HOLIDAY', 'WEEKEND', 'OFF_DAY'].includes(exceptionType)) || isWeekendDay) {
        totalCompensatory += worked_hours;
      } else if (status !== 'NO_ATTENDANCE' && status !== 'LEAVE') {
        totalViolation += violationHours;
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // net_violation_hours calculation:
    // Positive = shortfall/violation (employee owes hours)
    // Negative = credit/surplus (employee has extra hours)
    // Formula: violations - compensatory = net amount owed
    // If result is negative, employee has a credit
    const netViolation = totalViolation - totalCompensatory;

    // Reverse days array so latest date appears first
    days.reverse();

    return new Response(
      JSON.stringify({
        employee_id: targetEmployeeId,
        start_date: startDate,
        end_date: endDate,
        total_worked_hours: roundTo(totalWorked, 2),
        total_required_hours: roundTo(totalRequired, 2),
        total_violation_hours: roundTo(totalViolation, 2),
        total_compensatory_hours: roundTo(totalCompensatory, 2),
        net_violation_hours: roundTo(netViolation, 2),
        total_leaves: totalLeaves,
        days,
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
