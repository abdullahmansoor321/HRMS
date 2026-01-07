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
            "mb-6 p-4 rounded-xl border backdrop-blur-sm transition-all duration-300",
            tabInfo.color === 'blue' && "bg-blue-500/10 border-blue-500/30",
            tabInfo.color === 'green' && "bg-emerald-500/10 border-emerald-500/30",
            tabInfo.color === 'amber' && "bg-amber-500/10 border-amber-500/30",
        )}>
            <div className="flex items-start gap-3">
                <div className={cn(
                    "p-2 rounded-lg flex-shrink-0",
                    tabInfo.color === 'blue' && "bg-blue-500/20",
                    tabInfo.color === 'green' && "bg-emerald-500/20",
                    tabInfo.color === 'amber' && "bg-amber-500/20",
                )}>
                    <HelpCircle className={cn(
                        "h-5 w-5",
                        tabInfo.color === 'blue' && "text-blue-400",
                        tabInfo.color === 'green' && "text-emerald-400",
                        tabInfo.color === 'amber' && "text-amber-400",
                    )} />
                </div>
                <div>
                    <h3 className={cn(
                        "font-semibold text-base tracking-tight",
                        tabInfo.color === 'blue' && "text-blue-300",
                        tabInfo.color === 'green' && "text-emerald-300",
                        tabInfo.color === 'amber' && "text-amber-300",
                    )}>{tabInfo.title}</h3>
                    <p className={cn(
                        "text-sm mt-1.5 leading-relaxed",
                        tabInfo.color === 'blue' && "text-blue-400/80",
                        tabInfo.color === 'green' && "text-emerald-400/80",
                        tabInfo.color === 'amber' && "text-amber-400/80",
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
