-- Schema for ARYTECH HRMS
-- Enums
CREATE TYPE IF NOT EXISTS public.event_type AS ENUM ('CHECK_IN', 'CHECK_OUT');
CREATE TYPE IF NOT EXISTS public.entry_type AS ENUM ('CHECK_IN', 'CHECK_OUT');
CREATE TYPE IF NOT EXISTS public.request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE IF NOT EXISTS public.day_type AS ENUM ('HOLIDAY', 'WEEKEND', 'OFF_DAY', 'HALF_DAY', 'LEAVE');

-- Job Titles
CREATE TABLE IF NOT EXISTS public."JobTitles" (
  job_title_id bigserial PRIMARY KEY,
  title_name varchar NOT NULL UNIQUE,
  title_code varchar UNIQUE,
  level integer,
  is_active boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Attendance Policies
CREATE TABLE IF NOT EXISTS public."AttendancePolicies" (
  policy_id bigserial PRIMARY KEY,
  policy_name varchar NOT NULL UNIQUE,
  is_global_default boolean DEFAULT false,
  base_required_hours numeric NOT NULL,
  core_hours_start time,
  core_hours_end time,
  is_active boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Teams
CREATE TABLE IF NOT EXISTS public."Teams" (
  team_id bigserial PRIMARY KEY,
  team_name varchar NOT NULL UNIQUE,
  default_policy_id bigint REFERENCES public."AttendancePolicies"(policy_id),
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Employees
CREATE TABLE IF NOT EXISTS public."Employees" (
  employee_id bigserial PRIMARY KEY,
  name varchar,
  email varchar UNIQUE NOT NULL,
  job_title_id bigint REFERENCES public."JobTitles"(job_title_id),
  joined_at date,
  team_id bigint REFERENCES public."Teams"(team_id),
  policy_override_id bigint REFERENCES public."AttendancePolicies"(policy_id),
  is_active boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(),
  contact_no varchar
);

-- Roles
CREATE TABLE IF NOT EXISTS public."Roles" (
  role_id bigserial PRIMARY KEY,
  role_name varchar NOT NULL UNIQUE,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- EmployeeRoles
CREATE TABLE IF NOT EXISTS public."EmployeeRoles" (
  employee_role_id bigserial PRIMARY KEY,
  employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  role_id bigint NOT NULL REFERENCES public."Roles"(role_id)
);

-- Relationship types (reporting relationship types)
CREATE TABLE IF NOT EXISTS public."ReportingRelationshipTypes" (
  relationship_type_id bigserial PRIMARY KEY,
  type_name varchar NOT NULL UNIQUE,
  used_for_attendance boolean DEFAULT false,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Employee Reporting Structure
CREATE TABLE IF NOT EXISTS public."EmployeeReportingStructure" (
  structure_id bigserial PRIMARY KEY,
  employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  reports_to_employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  relationship_type_id bigint NOT NULL REFERENCES public."ReportingRelationshipTypes"(relationship_type_id)
);

-- Attendance Events
CREATE TABLE IF NOT EXISTS public."AttendanceEvents" (
  event_id bigserial PRIMARY KEY,
  employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  event_timestamp timestamp NOT NULL,
  event_type event_type NOT NULL
);

-- Missing Entry Requests
CREATE TABLE IF NOT EXISTS public."MissingEntryRequests" (
  request_id bigserial PRIMARY KEY,
  employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  date_of_entry date NOT NULL,
  entry_type entry_type NOT NULL,
  proposed_time timestamp NOT NULL,
  reason text,
  status request_status DEFAULT 'PENDING',
  reviewed_by_employee_id bigint REFERENCES public."Employees"(employee_id),
  reviewed_at timestamp,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Exception Days
CREATE TABLE IF NOT EXISTS public."ExceptionDays" (
  exception_id bigserial PRIMARY KEY,
  event_date date NOT NULL UNIQUE,
  day_type day_type NOT NULL,
  description varchar
);

-- Employee Policy History
CREATE TABLE IF NOT EXISTS public."EmployeePolicyHistory" (
  history_id bigserial PRIMARY KEY,
  employee_id bigint NOT NULL REFERENCES public."Employees"(employee_id),
  policy_id bigint NOT NULL REFERENCES public."AttendancePolicies"(policy_id),
  effective_from date DEFAULT CURRENT_DATE,
  changed_by_employee_id bigint REFERENCES public."Employees"(employee_id),
  change_reason text,
  created_at timestamptz DEFAULT now()
);

-- EXTRAS: storage and vault schemas are managed by Supabase; keep backups separately if needed.

-- Indexes
CREATE INDEX IF NOT EXISTS idx_attendanceevents_employee_ts ON public."AttendanceEvents" (employee_id, event_timestamp);
CREATE INDEX IF NOT EXISTS idx_missingentry_employee_date ON public."MissingEntryRequests" (employee_id, date_of_entry);
