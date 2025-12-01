import { Database } from './database'

// Extract table types
export type Employee = Database['public']['Tables']['Employees']['Row']
export type AttendanceEvent = Database['public']['Tables']['AttendanceEvents']['Row']
export type MissingEntryRequest = Database['public']['Tables']['MissingEntryRequests']['Row']
export type AttendancePolicy = Database['public']['Tables']['AttendancePolicies']['Row']
export type Department = Database['public']['Tables']['Departments']['Row']
export type JobTitle = Database['public']['Tables']['JobTitles']['Row']
export type Role = Database['public']['Tables']['Roles']['Row']

// Edge Function response types

export interface AuthMeResponse extends Employee {
    roles: string[]
    JobTitles: JobTitle | null
    Departments: Department | null
}

export interface DailySummaryResponse {
    date: string
    employee_id: number
    first_check_in: string | null
    last_check_out: string | null
    worked_hours: number
    core_hours_window: string | null
    core_absence_hours: number
    penalty_hours: number
    base_required_hours: number
    effective_required_hours: number
    violation_hours: number
    status: 'OK' | 'VIOLATION' | 'NO_ATTENDANCE' | 'EXCEPTION_DAY' | 'LEAVE'
    exception_type?: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY' | null
    notes?: string | null
    sessions?: { check_in: string, check_out: string, hours: number }[]
}

export interface AggregateSummaryResponse {
    employee_id: number
    start_date: string
    end_date: string
    total_worked_hours: number
    total_required_hours: number
    total_violation_hours: number
    total_compensatory_hours: number
    net_violation_hours: number
    days: DailySummaryResponse[]
}

export interface OrganizationSummary {
    total_employees: number
    total_departments: number
    present_today: number
    absent_today: number
    late_arrivals: number
    early_departures: number
    violations_today: number
    avg_worked_hours: number
}

export interface DepartmentSummary {
    department_id: number
    department_name: string
    total_employees: number
    present_today: number
    absent_today: number
    late_count: number
    avg_worked_hours: number
    violations_count: number
}

export interface TeamMember {
    employee_id: number
    name: string
    email: string
    job_title: string
}

export interface PendingRequest extends MissingEntryRequest {
    employee: {
        name: string
        email: string
    }
}

// Form types
export interface CheckInRequest {
    // No body needed - uses auth context
}

export interface CheckOutRequest {
    // No body needed - uses auth context
}

export interface DailySummaryRequest {
    date: string // YYYY-MM-DD
    employee_id: number
}

export interface AggregateSummaryRequest {
    startDate: string // YYYY-MM-DD
    endDate: string // YYYY-MM-DD
    employee_id: number
}

export interface MissingEntryApprovalRequest {
    request_id: number
}

export interface MissingEntryRejectionRequest {
    request_id: number
}

export interface SubmitMissingEntryRequest {
    employee_id: number
    date_of_entry: string
    entry_type: 'CHECK_IN' | 'CHECK_OUT'
    proposed_time: string // ISO timestamp
    reason: string
}
