export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

// Database types - these will be replaced with generated types from Supabase CLI
export interface Database {
    public: {
        Tables: {
            Employees: {
                Row: {
                    employee_id: number
                    name: string
                    email: string
                    job_title_id: number | null
                    joined_at: string | null
                    team_id: number | null
                    policy_override_id: number | null
                    is_active: boolean
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    employee_id?: number
                    name: string
                    email: string
                    job_title_id?: number | null
                    joined_at?: string | null
                    team_id?: number | null
                    policy_override_id?: number | null
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    employee_id?: number
                    name?: string
                    email?: string
                    job_title_id?: number | null
                    joined_at?: string | null
                    team_id?: number | null
                    policy_override_id?: number | null
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
            }
            AttendanceEvents: {
                Row: {
                    event_id: number
                    employee_id: number
                    event_timestamp: string
                    event_type: 'CHECK_IN' | 'CHECK_OUT'
                }
                Insert: {
                    event_id?: number
                    employee_id: number
                    event_timestamp: string
                    event_type: 'CHECK_IN' | 'CHECK_OUT'
                }
                Update: {
                    event_id?: number
                    employee_id?: number
                    event_timestamp?: string
                    event_type?: 'CHECK_IN' | 'CHECK_OUT'
                }
            }
            MissingEntryRequests: {
                Row: {
                    request_id: number
                    employee_id: number
                    date_of_entry: string
                    entry_type: 'CHECK_IN' | 'CHECK_OUT'
                    proposed_time: string
                    reason: string
                    status: 'PENDING' | 'APPROVED' | 'REJECTED'
                    reviewed_by_employee_id: number | null
                    reviewed_at: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    request_id?: number
                    employee_id: number
                    date_of_entry: string
                    entry_type: 'CHECK_IN' | 'CHECK_OUT'
                    proposed_time: string
                    reason: string
                    status?: 'PENDING' | 'APPROVED' | 'REJECTED'
                    reviewed_by_employee_id?: number | null
                    reviewed_at?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    request_id?: number
                    employee_id?: number
                    date_of_entry?: string
                    entry_type?: 'CHECK_IN' | 'CHECK_OUT'
                    proposed_time?: string
                    reason?: string
                    status?: 'PENDING' | 'APPROVED' | 'REJECTED'
                    reviewed_by_employee_id?: number | null
                    reviewed_at?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            AttendancePolicies: {
                Row: {
                    policy_id: number
                    policy_name: string
                    is_global_default: boolean
                    base_required_hours: string
                    core_hours_start: string
                    core_hours_end: string
                    is_active: boolean
                    created_at: string
                    updated_at: string
                }
            }
            Teams: {
                Row: {
                    team_id: number
                    team_name: string
                    default_policy_id: number | null
                    created_at: string
                    updated_at: string
                }
            }
            JobTitles: {
                Row: {
                    job_title_id: number
                    title_name: string
                    title_code: string
                    level: number
                    is_active: boolean
                    created_at: string
                    updated_at: string
                }
            }
            Roles: {
                Row: {
                    role_id: number
                    role_name: string
                    created_at: string
                    updated_at: string
                }
            }
            EmployeeRoles: {
                Row: {
                    employee_role_id: number
                    employee_id: number
                    role_id: number
                }
            }
            EmployeeReportingStructure: {
                Row: {
                    structure_id: number
                    employee_id: number
                    reports_to_employee_id: number
                    relationship_type_id: number
                }
            }
            ReportingRelationshipTypes: {
                Row: {
                    relationship_type_id: number
                    type_name: string
                    used_for_attendance: boolean
                    created_at: string
                    updated_at: string
                }
            }
            ExceptionDays: {
                Row: {
                    exception_id: number
                    event_date: string
                    day_type: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY' | 'HALF_DAY'
                    description: string | null
                }
            }
        }
        Views: Record<string, never>
        Functions: Record<string, never>
        Enums: Record<string, never>
    }
}
