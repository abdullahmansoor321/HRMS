'use client'

import { EmployeeWithRelations } from '@/hooks/useEmployees'
import { useReportingStructure } from '@/hooks/useReportingStructure'
import { useEmployees } from '@/hooks/useEmployees'
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    Mail,
    Phone,
    Calendar,
    Building2,
    Briefcase,
    Shield,
    Clock,
    Edit,
    UserX,
    UserCheck,
    MapPin,
    Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMemo } from 'react'
import { format, parseISO } from 'date-fns'

interface EmployeeProfileCardProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    employee: EmployeeWithRelations | null
    onEdit?: (employee: EmployeeWithRelations) => void
    onDeactivate?: (employee: EmployeeWithRelations) => void
    onReactivate?: (employee: EmployeeWithRelations) => void
}

// Get initials from name
const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
}

// Generate consistent gradient from string
const getGradientFromString = (str: string) => {
    const gradients = [
        'from-blue-600 via-blue-500 to-cyan-400',
        'from-purple-600 via-purple-500 to-pink-400',
        'from-emerald-600 via-emerald-500 to-teal-400',
        'from-orange-600 via-orange-500 to-amber-400',
        'from-rose-600 via-rose-500 to-pink-400',
        'from-indigo-600 via-indigo-500 to-blue-400',
        'from-violet-600 via-violet-500 to-purple-400',
        'from-cyan-600 via-cyan-500 to-blue-400',
    ]
    let hash = 0
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash)
    }
    return gradients[Math.abs(hash) % gradients.length]
}

export function EmployeeProfileCard({
    open,
    onOpenChange,
    employee,
    onEdit,
    onDeactivate,
    onReactivate,
}: EmployeeProfileCardProps) {
    const { structures } = useReportingStructure()
    const { employees } = useEmployees()

    // Get current attendance approver for this employee
    const approverInfo = useMemo(() => {
        if (!employee || !structures || !employees) return null
        const approverRelation = structures.find(
            s => s.employee_id === employee.employee_id && s.RelationshipType?.used_for_attendance === true
        )
        if (!approverRelation) return null
        const approver = employees.find(e => e.employee_id === approverRelation.reports_to_employee_id)
        return approver ? { name: approver.name, email: approver.email } : null
    }, [employee, structures, employees])

    if (!employee) return null

    const formatDate = (dateStr: string | null | undefined) => {
        if (!dateStr) return 'Not set'
        try {
            return format(parseISO(dateStr), 'MMM d, yyyy')
        } catch {
            return dateStr
        }
    }

    const contactNo = (employee as EmployeeWithRelations & { contact_no?: string }).contact_no

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px] max-h-[90vh] p-0 overflow-hidden bg-transparent border-0 shadow-2xl">
                {/* Hidden title for accessibility */}
                <VisuallyHidden>
                    <DialogTitle>{employee.name} - Employee Profile</DialogTitle>
                </VisuallyHidden>
                {/* Main Card Container with Glass Effect */}
                <div className="relative bg-card/95 backdrop-blur-2xl rounded-2xl border border-white/10 overflow-y-auto max-h-[90vh]">

                    {/* Animated Header Gradient */}
                    <div className={cn(
                        "relative h-32 bg-gradient-to-br overflow-hidden",
                        getGradientFromString(employee.name)
                    )}>
                        {/* Decorative Elements */}
                        <div className="absolute inset-0">
                            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
                            <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-white/5 blur-xl" />
                            <div className="absolute top-4 right-4 w-20 h-20 rounded-full bg-white/5" />
                        </div>

                        {/* Status Badge */}
                        <div className="absolute top-4 right-4">
                            <Badge
                                className={cn(
                                    "text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-md border shadow-lg",
                                    employee.is_active
                                        ? 'bg-white/20 text-white border-white/30'
                                        : 'bg-red-500/80 text-white border-red-400/50'
                                )}
                            >
                                <span className={cn(
                                    "w-1.5 h-1.5 rounded-full mr-1.5",
                                    employee.is_active ? "bg-emerald-400 animate-pulse" : "bg-red-300"
                                )} />
                                {employee.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                        </div>
                    </div>

                    {/* Avatar - Floating over header/content boundary */}
                    <div className="relative px-6">
                        <div className="absolute -top-12 left-6">
                            <div className="relative">
                                <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-white/30 to-white/10 backdrop-blur-xl flex items-center justify-center text-white text-3xl font-bold shadow-2xl border-4 border-card ring-4 ring-white/10">
                                    {getInitials(employee.name)}
                                </div>
                                {employee.is_active && (
                                    <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg border-2 border-card">
                                        <Sparkles className="h-3 w-3 text-white" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="pt-16 px-6 pb-6">
                        {/* Name and Title */}
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-foreground tracking-tight">
                                {employee.name}
                            </h2>
                            <div className="flex items-center gap-2 mt-1.5">
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <Briefcase className="h-3.5 w-3.5" />
                                    <span>{employee.JobTitles?.title_name || 'No title'}</span>
                                </div>
                                <span className="text-muted-foreground/30">•</span>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <Building2 className="h-3.5 w-3.5" />
                                    <span>{employee.Teams?.team_name || 'No team'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Contact Info Grid */}
                        <div className="grid grid-cols-1 gap-3 mb-6">
                            <InfoTile
                                icon={Mail}
                                label="Email"
                                value={employee.email}
                                iconColor="text-blue-400"
                                bgColor="bg-blue-500/10"
                            />
                            <InfoTile
                                icon={Phone}
                                label="Phone"
                                value={contactNo || 'Not set'}
                                iconColor="text-emerald-400"
                                bgColor="bg-emerald-500/10"
                            />
                            <InfoTile
                                icon={Calendar}
                                label="Joined"
                                value={formatDate(employee.joined_at)}
                                iconColor="text-purple-400"
                                bgColor="bg-purple-500/10"
                            />
                            <InfoTile
                                icon={MapPin}
                                label="Status"
                                value={employee.is_active ? 'Active Employee' : 'Inactive'}
                                iconColor="text-amber-400"
                                bgColor="bg-amber-500/10"
                            />
                        </div>

                        {/* Policy & Approver Section */}
                        <div className="space-y-3 mb-6">
                            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/60">
                                Attendance Settings
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                {/* Policy Card */}
                                <div className="p-4 rounded-xl bg-gradient-to-br from-muted/50 to-muted/20 border border-border/30 hover:border-primary/30 transition-colors group">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                                            <Clock className="h-4 w-4 text-primary" />
                                        </div>
                                    </div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">
                                        Policy
                                    </p>
                                    <p className="text-sm font-bold text-foreground">
                                        {employee.AttendancePolicies?.policy_name || 'Team Default'}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        {employee.AttendancePolicies?.base_required_hours
                                            ? `${employee.AttendancePolicies.base_required_hours}h required/day`
                                            : 'Inherits from team'}
                                    </p>
                                </div>

                                {/* Approver Card */}
                                <div className="p-4 rounded-xl bg-gradient-to-br from-muted/50 to-muted/20 border border-border/30 hover:border-emerald-500/30 transition-colors group">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="p-2 rounded-lg bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors">
                                            <Shield className="h-4 w-4 text-emerald-400" />
                                        </div>
                                    </div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">
                                        Approver
                                    </p>
                                    <p className="text-sm font-bold text-foreground">
                                        {approverInfo?.name || 'Not Assigned'}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-0.5 break-all">
                                        {approverInfo?.email || 'No approver configured'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-3 pt-4 border-t border-border/30">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onOpenChange(false)}
                                className="flex-1 text-muted-foreground hover:text-foreground"
                            >
                                Close
                            </Button>
                            {employee.is_active && onDeactivate && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        onOpenChange(false)
                                        onDeactivate(employee)
                                    }}
                                    className="text-amber-400 border-amber-500/30 hover:bg-amber-500/10 hover:border-amber-500/50"
                                >
                                    <UserX className="h-4 w-4 mr-1.5" />
                                    Deactivate
                                </Button>
                            )}
                            {!employee.is_active && onReactivate && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        onOpenChange(false)
                                        onReactivate(employee)
                                    }}
                                    className="text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 hover:border-emerald-500/50"
                                >
                                    <UserCheck className="h-4 w-4 mr-1.5" />
                                    Reactivate
                                </Button>
                            )}
                            {onEdit && (
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        onOpenChange(false)
                                        onEdit(employee)
                                    }}
                                    className="bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 shadow-lg shadow-primary/25"
                                >
                                    <Edit className="h-4 w-4 mr-1.5" />
                                    Edit Profile
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

// Helper component for info tiles
function InfoTile({
    icon: Icon,
    label,
    value,
    iconColor,
    bgColor,
}: {
    icon: React.ComponentType<{ className?: string }>
    label: string
    value: string
    iconColor: string
    bgColor: string
}) {
    return (
        <div className="p-3 rounded-xl bg-muted/30 hover:bg-muted/40 transition-colors border border-transparent hover:border-border/30 group">
            <div className="flex items-start gap-3">
                <div className={cn("p-2 rounded-lg shrink-0", bgColor)}>
                    <Icon className={cn("h-4 w-4", iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 mb-0.5">
                        {label}
                    </p>
                    <p className="text-sm font-medium text-foreground break-all group-hover:text-primary transition-colors">
                        {value}
                    </p>
                </div>
            </div>
        </div>
    )
}
