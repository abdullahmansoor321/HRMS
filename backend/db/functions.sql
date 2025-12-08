-- Function definitions (exported from live Supabase DB)

CREATE OR REPLACE FUNCTION public.assign_approver_role_on_attendance_relationship()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    approver_role_id INTEGER;
    is_attendance_approver BOOLEAN;
BEGIN
    -- Check if this relationship type is used for attendance
    SELECT used_for_attendance INTO is_attendance_approver 
    FROM "ReportingRelationshipTypes" 
    WHERE relationship_type_id = NEW.relationship_type_id;
    
    -- Only proceed if this is an attendance approver relationship
    IF is_attendance_approver = TRUE THEN
        -- Get the "Approver" role ID
        SELECT role_id INTO approver_role_id 
        FROM "Roles" 
        WHERE role_name = 'Approver' 
        LIMIT 1;
        
        -- If Approver role exists, assign it to the reports_to person (the approver)
        IF approver_role_id IS NOT NULL THEN
            -- Check if the person already has this role
            IF NOT EXISTS (
                SELECT 1 FROM "EmployeeRoles" 
                WHERE employee_id = NEW.reports_to_employee_id 
                AND role_id = approver_role_id
            ) THEN
                INSERT INTO "EmployeeRoles" (employee_id, role_id)
                VALUES (NEW.reports_to_employee_id, approver_role_id);
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$function$


CREATE OR REPLACE FUNCTION public.assign_default_employee_role()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_employee_role_id INTEGER;
BEGIN
    -- Get the "Employee" role ID (role_id = 1)
    SELECT role_id INTO v_employee_role_id FROM "Roles" WHERE role_name = 'Employee' LIMIT 1;
    
    -- If Employee role exists, assign it to the new employee
    IF v_employee_role_id IS NOT NULL THEN
        -- Check if the employee already has this role (shouldn't happen on INSERT, but safety check)
        IF NOT EXISTS (
            SELECT 1 FROM "EmployeeRoles" 
            WHERE employee_id = NEW.employee_id AND role_id = v_employee_role_id
        ) THEN
            INSERT INTO "EmployeeRoles" (employee_id, role_id)
            VALUES (NEW.employee_id, v_employee_role_id);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$function$


CREATE OR REPLACE FUNCTION public.can_approve_for(target_employee_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
SELECT EXISTS (
  SELECT 1 
  FROM public."EmployeeReportingStructure" ers
  JOIN public."ReportingRelationshipTypes" rrt ON ers.relationship_type_id = rrt.relationship_type_id
  WHERE ers.employee_id = target_employee_id
  AND ers.reports_to_employee_id = public.get_employee_id_bigint()
  AND rrt.used_for_attendance = TRUE
)
OR public.is_admin();
$function$


CREATE OR REPLACE FUNCTION public.check_missing_entry_date()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Only validate on INSERT or when date_of_entry is being changed
    IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.date_of_entry != OLD.date_of_entry) THEN
        IF NEW.date_of_entry < CURRENT_DATE - INTERVAL '7 days' THEN
            RAISE EXCEPTION 'Missing entry requests can only be submitted for dates within the last 7 days';
        END IF;
    END IF;
    RETURN NEW;
END;
$function$


CREATE OR REPLACE FUNCTION public.get_employee_id()
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  emp_id INTEGER;
BEGIN
  SELECT employee_id INTO emp_id
  FROM public."Employees"
  WHERE email = auth.email();
  RETURN emp_id;
END;
$function$


CREATE OR REPLACE FUNCTION public.get_employee_id_bigint()
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT employee_id
  FROM public."Employees"
  WHERE email = auth.email()
  LIMIT 1;
$function$


CREATE OR REPLACE FUNCTION public.get_employee_policy_for_date(p_employee_id bigint, p_date date)
 RETURNS TABLE(policy_id bigint, policy_name character varying, base_required_hours numeric, core_hours_start time without time zone, core_hours_end time without time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_policy_id BIGINT;
BEGIN
    -- Get the most recent policy assignment before or on p_date
    SELECT eph.policy_id INTO v_policy_id
    FROM public."EmployeePolicyHistory" eph
    WHERE eph.employee_id = p_employee_id
    AND eph.effective_from <= p_date
    ORDER BY eph.effective_from DESC
    LIMIT 1;
    
    -- If no history found, fall back to current assignment
    IF v_policy_id IS NULL THEN
        SELECT e.policy_override_id INTO v_policy_id
        FROM public."Employees" e
        WHERE e.employee_id = p_employee_id;
        
        IF v_policy_id IS NULL THEN
            SELECT t.default_policy_id INTO v_policy_id
            FROM public."Employees" e
            JOIN public."Teams" t ON e.team_id = t.team_id
            WHERE e.employee_id = p_employee_id;
        END IF;
        
        IF v_policy_id IS NULL THEN
            SELECT ap.policy_id INTO v_policy_id
            FROM public."AttendancePolicies" ap
            WHERE ap.is_global_default = true
            AND ap.is_active = true
            LIMIT 1;
        END IF;
    END IF;
    
    RETURN QUERY
    SELECT 
        ap.policy_id,
        ap.policy_name,
        ap.base_required_hours,
        ap.core_hours_start,
        ap.core_hours_end
    FROM public."AttendancePolicies" ap
    WHERE ap.policy_id = v_policy_id;
END;
$function$


CREATE OR REPLACE FUNCTION public.handle_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$


CREATE OR REPLACE FUNCTION public.has_role(role_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public."EmployeeRoles" er
    JOIN public."Roles" r ON er.role_id = r.role_id
    JOIN public."Employees" e ON er.employee_id = e.employee_id
    WHERE e.email = auth.email()
    AND r.role_name = has_role.role_name
  );
$function$


CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN public.has_role('Admin');
END;
$function$


CREATE OR REPLACE FUNCTION public.is_approver()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN public.has_role('Approver');
END;
$function$


CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$
-- Postgres helper functions and trigger functions
-- Auth helpers (supabase provides auth.email(), auth.jwt(), auth.role(), auth.uid())

-- has_role: check whether current JWT email has a role
CREATE OR REPLACE FUNCTION public.has_role(role_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public."EmployeeRoles" er
    JOIN public."Roles" r ON er.role_id = r.role_id
    JOIN public."Employees" e ON er.employee_id = e.employee_id
    WHERE e.email = auth.email()
    AND r.role_name = role_name
  );
$function$;

-- is_admin / is_approver
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
BEGIN
  RETURN public.has_role('Admin');
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_approver()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
BEGIN
  RETURN public.has_role('Approver');
END;
$function$;

-- get_employee_id (integer) and bigint variants
CREATE OR REPLACE FUNCTION public.get_employee_id()
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
DECLARE
  emp_id INTEGER;
BEGIN
  SELECT employee_id INTO emp_id
  FROM public."Employees"
  WHERE email = auth.email()
  LIMIT 1;
  RETURN emp_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_employee_id_bigint()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
  SELECT employee_id
  FROM public."Employees"
  WHERE email = auth.email()
  LIMIT 1;
$function$;

-- can_approve_for: check if the current user can approve for target employee
CREATE OR REPLACE FUNCTION public.can_approve_for(target_employee_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $function$
SELECT EXISTS (
  SELECT 1
  FROM public."EmployeeReportingStructure" ers
  JOIN public."ReportingRelationshipTypes" rrt ON ers.relationship_type_id = rrt.relationship_type_id
  WHERE ers.employee_id = target_employee_id
    AND ers.reports_to_employee_id = public.get_employee_id_bigint()
    AND rrt.used_for_attendance = TRUE
)
OR public.is_admin();
$function$;

-- get_employee_policy_for_date: resolve effective policy for employee on a date
CREATE OR REPLACE FUNCTION public.get_employee_policy_for_date(p_employee_id bigint, p_date date)
RETURNS TABLE(policy_id bigint, policy_name varchar, base_required_hours numeric, core_hours_start time, core_hours_end time)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_policy_id BIGINT;
BEGIN
  SELECT eph.policy_id INTO v_policy_id
  FROM public."EmployeePolicyHistory" eph
  WHERE eph.employee_id = p_employee_id
    AND eph.effective_from <= p_date
  ORDER BY eph.effective_from DESC
  LIMIT 1;

  IF v_policy_id IS NULL THEN
    SELECT e.policy_override_id INTO v_policy_id
    FROM public."Employees" e
    WHERE e.employee_id = p_employee_id;

    IF v_policy_id IS NULL THEN
      SELECT t.default_policy_id INTO v_policy_id
      FROM public."Employees" e
      JOIN public."Teams" t ON e.team_id = t.team_id
      WHERE e.employee_id = p_employee_id;
    END IF;

    IF v_policy_id IS NULL THEN
      SELECT ap.policy_id INTO v_policy_id
      FROM public."AttendancePolicies" ap
      WHERE ap.is_global_default = true
        AND ap.is_active = true
      LIMIT 1;
    END IF;
  END IF;

  RETURN QUERY
  SELECT ap.policy_id, ap.policy_name, ap.base_required_hours, ap.core_hours_start, ap.core_hours_end
  FROM public."AttendancePolicies" ap
  WHERE ap.policy_id = v_policy_id;
END;
$function$;

-- Trigger: assign default Employee role on new employee creation
CREATE OR REPLACE FUNCTION public.assign_default_employee_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_employee_role_id INTEGER;
BEGIN
  SELECT role_id INTO v_employee_role_id FROM public."Roles" WHERE role_name = 'Employee' LIMIT 1;
  IF v_employee_role_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public."EmployeeRoles" WHERE employee_id = NEW.employee_id AND role_id = v_employee_role_id
    ) THEN
      INSERT INTO public."EmployeeRoles" (employee_id, role_id) VALUES (NEW.employee_id, v_employee_role_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Trigger: assign approver role when a reporting relationship used for attendance is created
CREATE OR REPLACE FUNCTION public.assign_approver_role_on_attendance_relationship()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  approver_role_id INTEGER;
  is_attendance_approver BOOLEAN;
BEGIN
  SELECT used_for_attendance INTO is_attendance_approver FROM public."ReportingRelationshipTypes" WHERE relationship_type_id = NEW.relationship_type_id;
  IF is_attendance_approver = TRUE THEN
    SELECT role_id INTO approver_role_id FROM public."Roles" WHERE role_name = 'Approver' LIMIT 1;
    IF approver_role_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1 FROM public."EmployeeRoles" WHERE employee_id = NEW.reports_to_employee_id AND role_id = approver_role_id
      ) THEN
        INSERT INTO public."EmployeeRoles" (employee_id, role_id) VALUES (NEW.reports_to_employee_id, approver_role_id);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- check_missing_entry_date: enforce a 7-day insertion window
CREATE OR REPLACE FUNCTION public.check_missing_entry_date()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.date_of_entry != OLD.date_of_entry) THEN
    IF NEW.date_of_entry < CURRENT_DATE - INTERVAL '7 days' THEN
      RAISE EXCEPTION 'Missing entry requests can only be submitted for dates within the last 7 days';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- updated_at helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

-- Attach triggers
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_assign_default_employee_role') THEN
    CREATE TRIGGER trg_assign_default_employee_role AFTER INSERT ON public."Employees" FOR EACH ROW EXECUTE FUNCTION public.assign_default_employee_role();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_assign_approver_role_on_relationship') THEN
    CREATE TRIGGER trg_assign_approver_role_on_relationship AFTER INSERT ON public."EmployeeReportingStructure" FOR EACH ROW EXECUTE FUNCTION public.assign_approver_role_on_attendance_relationship();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_update_updated_at') THEN
    CREATE TRIGGER trg_update_updated_at BEFORE INSERT OR UPDATE ON public."Employees" FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    CREATE TRIGGER trg_update_updated_at_policies BEFORE INSERT OR UPDATE ON public."AttendancePolicies" FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    CREATE TRIGGER trg_update_updated_at_missing BEFORE INSERT OR UPDATE ON public."MissingEntryRequests" FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END$$;
