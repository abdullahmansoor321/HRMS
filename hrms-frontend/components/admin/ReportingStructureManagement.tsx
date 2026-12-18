'use client'

import { useState } from 'react'
import { ArrowRight, Network, Plus, Search, Trash2 } from 'lucide-react'
import {
    EmployeeAvatar,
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useEmployees } from '@/hooks/useEmployees'
import { useRelationshipTypes } from '@/hooks/useRelationshipTypes'
import { useReportingStructure } from '@/hooks/useReportingStructure'

export function ReportingStructureManagement() {
    const { structures, isLoading, error, createStructure, deleteStructure } = useReportingStructure()
    const { employees } = useEmployees()
    const { relationshipTypes } = useRelationshipTypes()

    const [open, setOpen] = useState(false)
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
    const [selectedManagerId, setSelectedManagerId] = useState('')
    const [selectedRelationshipTypeId, setSelectedRelationshipTypeId] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean
        structure: { structure_id: number; employeeName: string; managerName: string } | null
    }>({ open: false, structure: null })

    const handleCreate = async () => {
        if (selectedEmployeeId && selectedManagerId && selectedRelationshipTypeId) {
            await createStructure.mutateAsync({
                employee_id: parseInt(selectedEmployeeId, 10),
                reports_to_employee_id: parseInt(selectedManagerId, 10),
                relationship_type_id: parseInt(selectedRelationshipTypeId, 10),
            })
            setOpen(false)
            setSelectedEmployeeId('')
            setSelectedManagerId('')
            setSelectedRelationshipTypeId('')
        }
    }

    const handleDelete = async () => {
        if (deleteDialog.structure) {
            await deleteStructure.mutateAsync(deleteDialog.structure.structure_id)
            setDeleteDialog({ open: false, structure: null })
        }
    }

    const filteredStructures = (structures ?? []).filter(
        (s) =>
            s.Employee.name.toLowerCase().includes(searchTerm.toLowerCase())
            || s.Employee.email.toLowerCase().includes(searchTerm.toLowerCase())
            || s.Manager.name.toLowerCase().includes(searchTerm.toLowerCase())
            || s.RelationshipType.type_name.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    const groupedByEmployee = filteredStructures.reduce(
        (acc, s) => {
            const key = s.employee_id
            if (!acc[key]) {
                acc[key] = {
                    employee_id: s.employee_id,
                    name: s.Employee.name,
                    email: s.Employee.email,
                    managers: [],
                }
            }
            acc[key].managers.push({
                structure_id: s.structure_id,
                manager_id: s.reports_to_employee_id,
                manager_name: s.Manager.name,
                manager_email: s.Manager.email,
                relationship_type: s.RelationshipType.type_name,
                used_for_attendance: s.RelationshipType.used_for_attendance,
            })
            return acc
        },
        {} as Record<
            number,
            {
                employee_id: number
                name: string
                email: string
                managers: {
                    structure_id: number
                    manager_id: number
                    manager_name: string
                    manager_email: string
                    relationship_type: string
                    used_for_attendance: boolean
                }[]
            }
        >,
    )

    const totalRelationships = structures?.length ?? 0
    const uniqueEmployees = Object.keys(groupedByEmployee).length

    if (error) {
        return (
            <div className="space-y-4">
                <PageHeader title="Reporting Structure" />
                <ErrorBanner
                    message={error instanceof Error ? error.message : 'Failed to load reporting structures.'}
                    className="rounded-xl border border-border"
                />
            </div>
        )
    }

    return (
        <>
            <div className="space-y-5">
                <PageHeader
                    title="Reporting Structure"
                    meta={
                        <>
                            <span>{totalRelationships} reporting links</span>
                            <span aria-hidden="true">·</span>
                            <span>{uniqueEmployees} employees</span>
                        </>
                    }
                    actions={
                        <Button variant="gold" className="h-10" onClick={() => setOpen(true)}>
                            <Plus className="size-4" aria-hidden="true" />
                            Add Relationship
                        </Button>
                    }
                />

                <SectionPanel
                    headingId="reporting-structure-heading"
                    title="Approval & reporting hierarchy"
                    count={filteredStructures.length}
                    action={
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <Input
                                type="search"
                                placeholder="Search employee, manager, or type…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-9 pl-9 text-xs"
                            />
                        </div>
                    }
                >
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                            <Skeleton className="h-14 w-full" />
                        </div>
                    ) : filteredStructures.length === 0 ? (
                        <EmptyState
                            icon={<Network className="size-5" aria-hidden="true" />}
                            title={searchTerm ? 'No structures match your search' : 'No reporting structures yet'}
                            description="Define who reports to whom and which links authorize attendance approvals."
                            action={
                                !searchTerm ? (
                                    <Button variant="gold" size="sm" onClick={() => setOpen(true)}>
                                        <Plus className="size-3.5" aria-hidden="true" />
                                        Add Relationship
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-muted/35 text-xs font-medium text-muted-foreground">
                                        <th scope="col" className="py-3 pl-5 pr-3">Employee</th>
                                        <th scope="col" className="px-3 py-3">Reports To</th>
                                        <th scope="col" className="px-3 py-3">Relationship</th>
                                        <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredStructures.map((s) => (
                                        <tr key={s.structure_id} className="hover:bg-muted/25">
                                            <th scope="row" className="py-3.5 pl-5 pr-3 text-left font-normal">
                                                <div className="flex items-center gap-3">
                                                    <EmployeeAvatar name={s.Employee.name} size="sm" />
                                                    <div>
                                                        <p className="font-semibold text-foreground">{s.Employee.name}</p>
                                                        <p className="text-xs text-muted-foreground">{s.Employee.email}</p>
                                                    </div>
                                                </div>
                                            </th>
                                            <td className="px-3 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <ArrowRight className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                                                    <div>
                                                        <p className="font-medium text-foreground">{s.Manager.name}</p>
                                                        <p className="text-xs text-muted-foreground">{s.Manager.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <StatusPill tone={s.RelationshipType.used_for_attendance ? 'gold' : 'neutral'}>
                                                        {s.RelationshipType.type_name}
                                                    </StatusPill>
                                                    {s.RelationshipType.used_for_attendance && (
                                                        <StatusPill tone="positive">Attendance</StatusPill>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3.5 pl-3 pr-5 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label={`Delete reporting link from ${s.Employee.name} to ${s.Manager.name}`}
                                                    onClick={() =>
                                                        setDeleteDialog({
                                                            open: true,
                                                            structure: {
                                                                structure_id: s.structure_id,
                                                                employeeName: s.Employee.name,
                                                                managerName: s.Manager.name,
                                                            },
                                                        })
                                                    }
                                                    className="text-muted-foreground hover:text-destructive"
                                                >
                                                    <Trash2 className="size-4" aria-hidden="true" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionPanel>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Create Reporting Relationship</DialogTitle>
                        <DialogDescription>Define who reports to whom in your organization.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="employee">Employee (Who Reports)</Label>
                            <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees
                                        ?.filter((emp) => emp.employee_id.toString() !== selectedManagerId)
                                        .map((emp) => (
                                            <SelectItem key={emp.employee_id} value={emp.employee_id.toString()}>
                                                {emp.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="manager">Manager (Reports To)</Label>
                            <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a manager" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees
                                        ?.filter((emp) => emp.employee_id.toString() !== selectedEmployeeId)
                                        .map((emp) => (
                                            <SelectItem key={emp.employee_id} value={emp.employee_id.toString()}>
                                                {emp.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="relationship_type">Relationship Type</Label>
                            <Select value={selectedRelationshipTypeId} onValueChange={setSelectedRelationshipTypeId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select relationship type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {relationshipTypes?.map((type) => (
                                        <SelectItem key={type.relationship_type_id} value={type.relationship_type_id.toString()}>
                                            {type.type_name}
                                            {type.used_for_attendance ? ' (Attendance)' : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button
                            variant="gold"
                            onClick={handleCreate}
                            disabled={
                                !selectedEmployeeId
                                || !selectedManagerId
                                || !selectedRelationshipTypeId
                                || createStructure.isPending
                            }
                        >
                            {createStructure.isPending ? 'Creating…' : 'Create Relationship'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <AlertDialogContent className="max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Reporting Relationship</AlertDialogTitle>
                        <AlertDialogDescription>
                            Remove the link where <strong className="text-foreground">{deleteDialog.structure?.employeeName}</strong> reports to{' '}
                            <strong className="text-foreground">{deleteDialog.structure?.managerName}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
