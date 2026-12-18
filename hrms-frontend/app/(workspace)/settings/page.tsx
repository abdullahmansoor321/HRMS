import type { Metadata } from 'next'
import Link from 'next/link'
import {
    ArrowUpRight,
    Briefcase,
    CalendarOff,
    GitBranch,
    KeyRound,
    ShieldCheck,
    UserCog,
} from 'lucide-react'
import { PageHeader, SectionPanel } from '@/components/dashboard/OverviewPrimitives'

export const metadata: Metadata = { title: 'Settings | Cohesance' }

const settingsGroups = [
    {
        id: 'organization',
        title: 'Organization taxonomy',
        subtitle: 'Definitions referenced by People and Reporting structure',
        items: [
            {
                href: '/settings/organization/job-titles',
                label: 'Job titles',
                desc: 'Seniority levels, title codes, and activation state',
                icon: Briefcase,
            },
            {
                href: '/settings/organization/relationship-types',
                label: 'Relationship types',
                desc: 'Reporting types and attendance-approval flags',
                icon: GitBranch,
            },
        ],
        footerLinks: [
            { href: '/people/departments', label: 'Manage departments in People' },
            { href: '/people/structure', label: 'Edit reporting graph in People' },
        ],
    },
    {
        id: 'attendance-rules',
        title: 'Attendance rules',
        subtitle: 'Daily targets, core windows, and exception dates',
        items: [
            {
                href: '/settings/attendance/policies',
                label: 'Attendance policies',
                desc: 'Defaults, overrides, bulk assignments, and policy history',
                icon: ShieldCheck,
            },
            {
                href: '/settings/attendance/exceptions',
                label: 'Exception days',
                desc: 'Holidays, half-days, and non-working policy dates',
                icon: CalendarOff,
            },
        ],
    },
    {
        id: 'access',
        title: 'Access & roles',
        subtitle: 'Role definitions and explicit user role assignments',
        items: [
            {
                href: '/settings/access/roles',
                label: 'Roles',
                desc: 'Configured role labels and system role records',
                icon: KeyRound,
            },
            {
                href: '/settings/access/assignments',
                label: 'Role assignments',
                desc: 'Assign or revoke Admin, Approver, and Employee roles',
                icon: UserCog,
            },
        ],
    },
]

export default function SettingsLandingPage() {
    return (
        <div className="space-y-6">
            <PageHeader
                title="Settings"
                meta={<span>Organization definitions, attendance rules, and access administration</span>}
            />

            <div className="grid gap-6 lg:grid-cols-3">
                {settingsGroups.map((group) => (
                    <SectionPanel
                        key={group.id}
                        headingId={`settings-group-${group.id}`}
                        title={group.title}
                        subtitle={group.subtitle}
                    >
                        <div className="divide-y divide-border">
                            {group.items.map(({ href, label, desc, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className="group flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-muted/50 text-primary group-hover:border-primary/40">
                                            <Icon className="size-4" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-foreground group-hover:text-primary">{label}</p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                                        </div>
                                    </div>
                                    <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                                </Link>
                            ))}
                        </div>
                        {group.footerLinks && (
                            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border bg-muted/25 px-5 py-3 text-xs">
                                {group.footerLinks.map((link) => (
                                    <Link key={link.href} href={link.href} className="font-medium text-primary hover:underline">
                                        {link.label} →
                                    </Link>
                                ))}
                            </div>
                        )}
                    </SectionPanel>
                ))}
            </div>
        </div>
    )
}
