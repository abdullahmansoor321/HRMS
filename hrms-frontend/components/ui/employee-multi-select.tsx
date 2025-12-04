'use client'

import * as React from 'react'
import { X, Check, ChevronsUpDown, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface EmployeeOption {
    employee_id: number
    name: string
    email: string
}

interface EmployeeMultiSelectProps {
    employees: EmployeeOption[]
    selectedIds: number[]
    onChange: (ids: number[]) => void
    placeholder?: string
    disabled?: boolean
}

export function EmployeeMultiSelect({
    employees,
    selectedIds,
    onChange,
    placeholder = 'Select employees...',
    disabled = false,
}: EmployeeMultiSelectProps) {
    const [open, setOpen] = React.useState(false)
    const [searchQuery, setSearchQuery] = React.useState('')

    // Clear search when popover closes
    React.useEffect(() => {
        if (!open) {
            setSearchQuery('')
        }
    }, [open])

    const selectedEmployees = employees.filter((emp) => selectedIds.includes(emp.employee_id))
    
    const filteredEmployees = employees.filter((emp) => {
        const query = searchQuery.toLowerCase()
        return (
            emp.name.toLowerCase().includes(query) ||
            emp.email.toLowerCase().includes(query)
        )
    })

    const toggleEmployee = (employeeId: number) => {
        if (selectedIds.includes(employeeId)) {
            onChange(selectedIds.filter((id) => id !== employeeId))
        } else {
            onChange([...selectedIds, employeeId])
        }
    }

    const removeEmployee = (employeeId: number, e: React.MouseEvent) => {
        e.stopPropagation()
        onChange(selectedIds.filter((id) => id !== employeeId))
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        'w-full justify-between min-h-[42px] h-auto',
                        selectedIds.length > 0 ? 'px-2 py-2' : ''
                    )}
                    disabled={disabled}
                >
                    {selectedIds.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                            {selectedEmployees.map((emp) => (
                                <Badge
                                    key={emp.employee_id}
                                    variant="secondary"
                                    className="flex items-center gap-1 text-xs"
                                >
                                    <span className="max-w-[120px] truncate">{emp.email}</span>
                                    <X
                                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                                        onClick={(e) => removeEmployee(emp.employee_id, e)}
                                    />
                                </Badge>
                            ))}
                        </div>
                    ) : (
                        <span className="text-muted-foreground">{placeholder}</span>
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
                <Command shouldFilter={false}>
                    <div className="flex items-center border-b px-3">
                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <input
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>
                    <CommandList>
                        <CommandEmpty>No employees found.</CommandEmpty>
                        <CommandGroup className="max-h-[300px] overflow-auto">
                            {filteredEmployees.map((emp) => {
                                const isSelected = selectedIds.includes(emp.employee_id)
                                return (
                                    <CommandItem
                                        key={emp.employee_id}
                                        value={emp.email}
                                        onSelect={() => toggleEmployee(emp.employee_id)}
                                        className="cursor-pointer"
                                    >
                                        <div
                                            className={cn(
                                                'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                                                isSelected
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'opacity-50 [&_svg]:invisible'
                                            )}
                                        >
                                            <Check className="h-3 w-3" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-medium">{emp.name}</span>
                                            <span className="text-xs text-muted-foreground">{emp.email}</span>
                                        </div>
                                    </CommandItem>
                                )
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
