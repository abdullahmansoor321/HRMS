'use client'

import { useState } from 'react'
import { usePolicyManagement, PolicyDetails } from '@/hooks/usePolicyManagement'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { PolicyForm } from './PolicyForm'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    FileText,
    Plus,
    Edit,
    Clock,
    Star,
    MoreVertical,
    Search,
    XCircle,
    Timer,
    AlertCircle,
    CheckCircle2,
    Pause
} from 'lucide-react'
import { cn } from '@/lib/utils'

export function PolicyManagement() {
    const { policies, isLoading, error, deactivatePolicy } = usePolicyManagement()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingPolicy, setEditingPolicy] = useState<PolicyDetails | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{
        open: boolean
        policy: PolicyDetails | null
    }>({ open: false, policy: null })

    const handleEdit = (policy: PolicyDetails) => {
        setEditingPolicy(policy)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setEditingPolicy(null)
        setFormOpen(true)
    }

    const handleDeactivate = async () => {
        if (deactivateDialog.policy) {
            await deactivatePolicy.mutateAsync(deactivateDialog.policy.policy_id)
            setDeactivateDialog({ open: false, policy: null })
        }
    }

    const formatTime = (time: string | null) => {
        if (!time) return null
        return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        })
    }

    const filteredPolicies = policies?.filter(p =>
        p.policy_name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const activePolicies = filteredPolicies?.filter((p) => p.is_active) || []
    const inactivePolicies = filteredPolicies?.filter((p) => !p.is_active) || []

    if (error) {
        return (
            <Card className="border-red-500/30 bg-red-500/10">
                <CardContent className="pt-6">
                    <div className="text-center py-8">
                        <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-sm text-red-400 font-medium">Failed to load policies</p>
                        <p className="text-xs text-red-400/80 mt-2">
                            {error instanceof Error ? error.message : 'Please check your permissions and try again.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (isLoading) {
        return (
            <Card className="glass-card border-border/50">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-xl bg-muted/50" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40 bg-muted/50" />
                            <Skeleton className="h-4 w-60 bg-muted/50" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Skeleton className="h-48 rounded-xl bg-muted/50" />
                        <Skeleton className="h-48 rounded-xl bg-muted/50" />
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <Card className="glass-card border-border/50">
                <CardHeader className="pb-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                                <FileText className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <CardTitle className="text-lg text-foreground">Attendance Policies</CardTitle>
                                <CardDescription className="text-sm">
                                    {activePolicies.length} active policies
                                </CardDescription>
                            </div>
                        </div>
                        <Button onClick={handleAdd} className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg shadow-emerald-600/25">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Policy
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Search */}
                    {policies && policies.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search policies..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 bg-muted/50 border-border/50 focus:bg-background transition-colors"
                            />
                        </div>
                    )}

                    {activePolicies.length > 0 ? (
                        <div className="space-y-6">
                            {/* Active Policies Grid */}
                            <div className="grid gap-4 md:grid-cols-2">
                                {activePolicies.map((policy) => (
                                    <Card
                                        key={policy.policy_id}
                                        className={cn(
                                            "group relative overflow-hidden border-2 transition-all duration-200 hover:shadow-lg",
                                            policy.is_global_default
                                                ? "border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-yellow-500/10"
                                                : "border-border/50 hover:border-emerald-500/30"
                                        )}
                                    >
                                        {/* Status indicator */}
                                        <div className={cn(
                                            "absolute top-0 left-0 right-0 h-1",
                                            policy.is_global_default ? "bg-gradient-to-r from-amber-400 to-yellow-500" : "bg-emerald-500"
                                        )} />

                                        <CardHeader className="pb-3 pt-5">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "h-10 w-10 rounded-xl flex items-center justify-center",
                                                        policy.is_global_default
                                                            ? "bg-amber-500/20"
                                                            : "bg-emerald-500/20"
                                                    )}>
                                                        {policy.is_global_default ? (
                                                            <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
                                                        ) : (
                                                            <FileText className="h-5 w-5 text-emerald-400" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <CardTitle className="text-base flex items-center gap-2 text-foreground">
                                                            {policy.policy_name}
                                                        </CardTitle>
                                                        {policy.is_global_default && (
                                                            <Badge variant="secondary" className="mt-1 text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">
                                                                Default Policy
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44">
                                                        <DropdownMenuItem onClick={() => handleEdit(policy)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit Policy
                                                        </DropdownMenuItem>
                                                        {!policy.is_global_default && (
                                                            <>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => setDeactivateDialog({ open: true, policy })}
                                                                    className="text-red-600 focus:text-red-600"
                                                                >
                                                                    <Pause className="mr-2 h-4 w-4" />
                                                                    Deactivate
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            {/* Hours Visual */}
                                            <div className="p-4 bg-muted/50 rounded-xl space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <Timer className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm text-muted-foreground">Required Hours</span>
                                                    </div>
                                                    <span className="text-lg font-bold text-foreground">
                                                        {policy.base_required_hours}h
                                                    </span>
                                                </div>

                                                {/* Progress visualization */}
                                                <div className="h-2 bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className={cn(
                                                            "h-full rounded-full",
                                                            policy.is_global_default
                                                                ? "bg-gradient-to-r from-amber-400 to-yellow-500"
                                                                : "bg-gradient-to-r from-emerald-400 to-teal-500"
                                                        )}
                                                        style={{ width: `${Math.min((policy.base_required_hours / 12) * 100, 100)}%` }}
                                                    />
                                                </div>
                                            </div>

                                            {/* Core Hours */}
                                            <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                                                <Clock className="h-5 w-5 text-blue-400 flex-shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs text-blue-400 font-medium">Core Hours</p>
                                                    <p className="text-sm font-semibold text-blue-300">
                                                        {policy.core_hours_start && policy.core_hours_end
                                                            ? `${formatTime(policy.core_hours_start)} - ${formatTime(policy.core_hours_end)}`
                                                            : 'Not configured'}
                                                    </p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {/* Inactive Policies */}
                            {inactivePolicies.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                                        <h3 className="text-sm font-medium text-muted-foreground">
                                            Inactive Policies ({inactivePolicies.length})
                                        </h3>
                                    </div>
                                    <div className="space-y-2">
                                        {inactivePolicies.map((policy) => (
                                            <div
                                                key={policy.policy_id}
                                                className="flex items-center justify-between p-3 bg-muted/50 border border-border/50 rounded-xl"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 bg-muted rounded-lg flex items-center justify-center">
                                                        <FileText className="h-4 w-4 text-muted-foreground" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-muted-foreground">{policy.policy_name}</p>
                                                        <p className="text-xs text-muted-foreground/70">
                                                            {policy.base_required_hours}h/day
                                                        </p>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary" className="text-muted-foreground">Inactive</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="h-16 w-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <FileText className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-foreground font-medium">
                                {searchTerm ? 'No policies match your search' : 'No attendance policies yet'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {searchTerm
                                    ? 'Try a different search term'
                                    : 'Create your first policy to define working hour requirements'}
                            </p>
                            {!searchTerm && (
                                <Button onClick={handleAdd} className="mt-4">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Create Policy
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <PolicyForm open={formOpen} onOpenChange={setFormOpen} policy={editingPolicy} />

            <AlertDialog
                open={deactivateDialog.open}
                onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
                                <Pause className="h-5 w-5 text-amber-400" />
                            </div>
                            <AlertDialogTitle className="text-foreground">Deactivate Policy</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-left">
                            Are you sure you want to deactivate <strong className="text-foreground">{deactivateDialog.policy?.policy_name}</strong>?
                            This policy will no longer be available for assignment to new employees or teams.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-amber-600 hover:bg-amber-700 rounded-lg">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
