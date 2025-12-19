'use client'

import { HelpCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TabDescription {
    title: string
    description: string
    color: 'blue' | 'green' | 'amber'
}

interface TabDescriptionBannerProps {
    tabInfo: TabDescription | undefined
}

/**
 * Shared help banner component for displaying tab descriptions.
 * Used by Employee, Approver, and Admin pages for consistency.
 */
export function TabDescriptionBanner({ tabInfo }: TabDescriptionBannerProps) {
    if (!tabInfo) return null

    return (
        <div className={cn(
            "mb-6 p-4 rounded-lg border",
            tabInfo.color === 'blue' && "bg-blue-50 border-blue-200",
            tabInfo.color === 'green' && "bg-green-50 border-green-200",
            tabInfo.color === 'amber' && "bg-amber-50 border-amber-200",
        )}>
            <div className="flex items-start gap-3">
                <div className={cn(
                    "p-2 rounded-lg flex-shrink-0",
                    tabInfo.color === 'blue' && "bg-blue-100",
                    tabInfo.color === 'green' && "bg-green-100",
                    tabInfo.color === 'amber' && "bg-amber-100",
                )}>
                    <HelpCircle className={cn(
                        "h-5 w-5",
                        tabInfo.color === 'blue' && "text-blue-600",
                        tabInfo.color === 'green' && "text-green-600",
                        tabInfo.color === 'amber' && "text-amber-600",
                    )} />
                </div>
                <div>
                    <h3 className={cn(
                        "font-semibold",
                        tabInfo.color === 'blue' && "text-blue-900",
                        tabInfo.color === 'green' && "text-green-900",
                        tabInfo.color === 'amber' && "text-amber-900",
                    )}>{tabInfo.title}</h3>
                    <p className={cn(
                        "text-sm mt-1",
                        tabInfo.color === 'blue' && "text-blue-700",
                        tabInfo.color === 'green' && "text-green-700",
                        tabInfo.color === 'amber' && "text-amber-700",
                    )}>{tabInfo.description}</p>
                </div>
            </div>
        </div>
    )
}

// Shared tab descriptions for self-dashboard tabs (used by all roles)
export const selfDashboardTabDescriptions: Record<string, TabDescription> = {
    'my-attendance': {
        title: 'Your Personal Attendance',
        description: 'Track your own attendance for the day. Check in/out and view your daily summary. Use the "Request Missing Entry" button if needed.',
        color: 'blue'
    },
    'my-history': {
        title: 'Your Attendance History',
        description: 'View your complete attendance records over any date range. This includes daily worked hours, violations, and leave days.',
        color: 'green'
    },
    'my-requests': {
        title: 'Your Missing Entry Requests',
        description: 'Track all your missing entry requests here. View pending, approved, and rejected requests with reasons.',
        color: 'amber'
    },
}

// Admin and Approver specific descriptions
export const adminApproverTabDescriptions: Record<string, TabDescription> = {
    'overview': {
        title: 'Live Feed',
        description: 'Monitor real-time attendance and organization metrics. See who is currently clocked in, out, or late across the organization.',
        color: 'blue'
    },
    'pending-requests': {
        title: 'Pending Approval Requests',
        description: 'Review and process missing entry requests. Approve valid requests or reject with a reason. Requests are grouped by session for easier review.',
        color: 'amber'
    },
    'employees': {
        title: 'Employee Management',
        description: 'Add, edit, and manage all employees in your organization. Search for specific staff members and view their contact information.',
        color: 'blue'
    },
    'org-summary': {
        title: 'Organization Summary',
        description: 'View attendance metrics for all employees across the organization. Analyze totals for worked hours, violations, and leave days.',
        color: 'green'
    },
    'team-summary': {
        title: 'Detailed Team Summary',
        description: 'Analyze your team members\' attendance over any date range. Click on any employee row to view their complete attendance history and records.',
        color: 'green'
    },
    'teams': {
        title: 'Team Management',
        description: 'Organize your workforce into teams with attendance policies. Assign team managers and manage team memberships.',
        color: 'blue'
    },
    'job-titles': {
        title: 'Job Titles',
        description: 'Define job titles and organizational hierarchy levels. Job title levels are used for reporting and policy application.',
        color: 'blue'
    },
    'attendance-policies': {
        title: 'Attendance Policies',
        description: 'Configure working hours, late thresholds, and other attendance rules. Policies are assigned at the team level.',
        color: 'blue'
    },
    'exceptions': {
        title: 'Exception Days',
        description: 'Manage holidays, off-days, and special dates. Attendance logic is adjusted for these dates across the organization.',
        color: 'amber'
    },
    'roles': {
        title: 'System Roles',
        description: 'Define roles that control system access. Assign permissions to different user categories.',
        color: 'blue'
    },
    'assign-roles': {
        title: 'Role Assignments',
        description: 'Assign system roles to employees to manage their access level (Employee, Approver, or Admin).',
        color: 'blue'
    },
    'relationship-types': {
        title: 'Relationship Types',
        description: 'Define types of reporting relationships (e.g., Direct Manager, Functional Manager).',
        color: 'blue'
    },
    'reporting': {
        title: 'Organization Structure',
        description: 'Define who reports to whom in your organization. This determines approval workflows and team visibility.',
        color: 'blue'
    },
}

