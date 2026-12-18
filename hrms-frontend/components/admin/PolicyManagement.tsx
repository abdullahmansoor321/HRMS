'use client'

import { useState } from 'react'
import { Clock, Edit, MoreHorizontal, Pause, Plus, Search, ShieldCheck, Star } from 'lucide-react'
import {
    EmptyState,
    ErrorBanner,
    PageHeader,
    SectionPanel,
    StatusPill,
} from '@/components/dashboard/OverviewPrimitives'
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
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { PolicyDetails, usePolicyManagement } from '@/hooks/usePolicyManagement'
import { PolicyForm } from './PolicyForm'

function formatCoreTime(time: string | null) {
    if (!time) return null
    return time.replace(/^(\d{1,2}:\d{2})(?::\d{2}(?:\.\d+)?)$/, '$1')
}

export function PolicyManagement() {
    const { policies, isLoading, error, deactivatePolicy } = usePolicyManagement()
    const [searchTerm, setSearchTerm] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingPolicy, setEditingPolicy] = useState<PolicyDetails | null>(null)
    const [deactivateDialog, setDeactivateDialog] = useState<{ open: boolean; policy: PolicyDetails | null }>({ open: false, policy: null })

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

    const filtered = (policies ?? []).filter((p) => p.policy_name.toLowerCase().includes(searchTerm.toLowerCase()))
    const activePolicies = filtered.filter((p) => p.is_active)
    const defaultPolicy = activePolicies.find((p) => p.is_global_default)
    const otherActivePolicies = activePolicies.filter((p) => !p.is_global_default)
    const inactivePolicies = filtered.filter((p) => !p.is_active)

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Attendance Policies" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load policies.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Attendance Policies"
                    meta={<span>{activePolicies.length} active policies · Required daily hours and PKT core windows</span>}
                    actions={
                        <Button variant="gold" className="h-10" onClick={handleAdd}>
                            <Plus className="size-4" aria-hidden="true" />
                            Create Policy
                        </Button>
                    }
                />

                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-28 w-full rounded-xl" />
                        <Skeleton className="h-48 w-full rounded-xl" />
                    </div>
                ) : (
                    <>
                        {defaultPolicy && (
                            <section
                                aria-label="Global default policy"
                                className="cohesance-hero-band flex flex-col gap-4 rounded-xl border border-primary/40 p-5 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex items-start gap-3.5">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/40 bg-accent text-primary">
                                        <Star className="size-5 fill-primary" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-display text-lg font-semibold text-foreground">{defaultPolicy.policy_name}</h2>
                                            <StatusPill tone="gold">Global Default</StatusPill>
                                        </div>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Applies automatically to employees without a team default or individual policy override.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-6">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Required hours</p>
                                        <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                                            {defaultPolicy.base_required_hours}h / day
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Core hours (PKT)</p>
                                        <p className="font-mono text-sm font-semibold tabular-nums text-primary">
                                            {defaultPolicy.core_hours_start && defaultPolicy.core_hours_end
                                                ? `${formatCoreTime(defaultPolicy.core_hours_start)} – ${formatCoreTime(defaultPolicy.core_hours_end)}`
                                                : 'Flexible'}
                                        </p>
                                    </div>
                                    <Button size="sm" variant="outline" onClick={() => handleEdit(defaultPolicy)}>
                                        <Edit className="size-3.5" aria-hidden="true" />
                                        Edit
                                    </Button>
                                </div>
                            </section>
                        )}

                        <SectionPanel
                            headingId="policies-table-heading"
                            title="All active policies"
                            count={activePolicies.length}
                            action={
                                policies && policies.length > 0 ? (
                                    <div className="relative w-full sm:w-64">
                                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                        <Input
                                            type="search"
                                            placeholder="Search policies…"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="h-9 pl-9 text-xs"
                                        />
                                    </div>
                                ) : undefined
                            }
                        >
                            {activePolicies.length === 0 ? (
                                <EmptyState
                                    icon={<ShieldCheck className="size-5" aria-hidden="true" />}
                                    title={searchTerm ? 'No policies match your search' : 'No attendance policies yet'}
                                    description="Create a policy to define working hour requirements and core attendance windows."
                                    action={
                                        !searchTerm ? (
                                            <Button variant="gold" size="sm" onClick={handleAdd}>
                                                <Plus className="size-3.5" aria-hidden="true" />
                                                Create Policy
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                                <th scope="col" className="py-3 pl-5 pr-3">Policy Name</th>
                                                <th scope="col" className="px-3 py-3">Required / Day</th>
                                                <th scope="col" className="px-3 py-3">Core Window (PKT)</th>
                                                <th scope="col" className="px-3 py-3">Scope</th>
                                                <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {(defaultPolicy ? [defaultPolicy, ...otherActivePolicies] : activePolicies).map((policy) => (
                                                <tr key={policy.policy_id} className="hover:bg-muted/25">
                                                    <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-semibold text-foreground">
                                                        {policy.policy_name}
                                                    </th>
                                                    <td className="px-3 py-3.5 font-mono font-medium tabular-nums text-foreground">
                                                        {policy.base_required_hours}h
                                                    </td>
                                                    <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Clock className="size-3.5 text-primary" aria-hidden="true" />
                                                            {policy.core_hours_start && policy.core_hours_end
                                                                ? `${formatCoreTime(policy.core_hours_start)} – ${formatCoreTime(policy.core_hours_end)}`
                                                                : 'No core window'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3.5">
                                                        {policy.is_global_default ? (
                                                            <StatusPill tone="gold">Global Default</StatusPill>
                                                        ) : (
                                                            <StatusPill tone="neutral">Assigned / Override</StatusPill>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 pl-3 pr-5 text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${policy.policy_name}`}>
                                                                    <MoreHorizontal className="size-4" aria-hidden="true" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-44">
                                                                <DropdownMenuItem onClick={() => handleEdit(policy)}>
                                                                    <Edit className="mr-2 size-4" aria-hidden="true" />
                                                                    Edit & Assign
                                                                </DropdownMenuItem>
                                                                {!policy.is_global_default && (
                                                                    <>
                                                                        <DropdownMenuSeparator />
                                                                        <DropdownMenuItem
                                                                            onClick={() => setDeactivateDialog({ open: true, policy })}
                                                                            className="text-destructive focus:text-destructive"
                                                                        >
                                                                            <Pause className="mr-2 size-4" aria-hidden="true" />
                                                                            Deactivate
                                                                        </DropdownMenuItem>
                                                                    </>
                                                                )}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </SectionPanel>

                        {inactivePolicies.length > 0 && (
                            <details className="overflow-hidden rounded-xl border border-border bg-card">
                                <summary className="cursor-pointer px-5 py-3 text-xs font-semibold text-muted-foreground hover:bg-muted/25">
                                    Inactive policies ({inactivePolicies.length})
                                </summary>
                                <ul className="divide-y divide-border border-t border-border">
                                    {inactivePolicies.map((policy) => (
                                        <li key={policy.policy_id} className="flex items-center justify-between px-5 py-3 text-sm text-muted-foreground">
                                            <span>{policy.policy_name}</span>
                                            <span className="font-mono text-xs">{policy.base_required_hours}h/day</span>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        )}
                    </>
                )}
            </div>

            <PolicyForm open={formOpen} onOpenChange={setFormOpen} policy={editingPolicy} />

            <AlertDialog open={deactivateDialog.open} onOpenChange={(open) => setDeactivateDialog({ ...deactivateDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Deactivate Policy</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to deactivate <strong className="text-foreground">{deactivateDialog.policy?.policy_name}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeactivate} className="bg-destructive text-white hover:bg-destructive/90">
                            Deactivate
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
