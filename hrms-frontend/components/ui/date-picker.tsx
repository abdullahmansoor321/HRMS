"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  value?: Date
  // Backwards compatibility: also accept `date` prop if some usages use it
  date?: Date
  onChange?: (date: Date | undefined) => void
  // Backwards compatibility: also accept `onSelect` prop if some usages use it
  onSelect?: (date: Date | undefined) => void
  placeholder?: string
  ariaLabel?: string
  disabled?: boolean
  minDate?: Date
  maxDate?: Date
  todayDate?: Date
  className?: string
}

export function DatePicker({
  value,
  date,
  onChange,
  onSelect,
  placeholder = "Pick a date",
  ariaLabel,
  disabled = false,
  minDate,
  maxDate,
  todayDate,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selectedDate = value || date

  // Keyboard shortcuts
  React.useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
      } else if (e.key === 't' || e.key === 'T') {
        // Quick select today
        const today = todayDate ?? new Date()
        if (onChange) onChange(today)
        else if (onSelect) onSelect(today)
        setOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onChange, onSelect, todayDate])

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onChange) onChange(undefined)
    else if (onSelect) onSelect(undefined)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={ariaLabel && selectedDate ? ariaLabel + ': ' + format(selectedDate, 'PPP') : ariaLabel}
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal h-10 group relative",
            "transition-all duration-200 hover:border-primary/50 hover:shadow-sm",
            !selectedDate && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className={cn(
            "mr-2 h-4 w-4 text-gray-400 transition-all duration-200",
            open && "scale-110 text-primary"
          )} />
          {selectedDate ? (
            <span className="flex-1">{format(selectedDate, "PPP")}</span>
          ) : (
            <span className="flex-1">{placeholder}</span>
          )}
          {selectedDate && !disabled && (
            <X
              className={cn(
                "h-4 w-4 text-muted-foreground hover:text-foreground transition-all duration-200",
                "opacity-0 group-hover:opacity-100 ml-auto"
              )}
              onClick={handleClear}
            />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-auto p-0",
          "animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200"
        )}
        align="start"
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(d) => {
            // prefer onChange, otherwise call onSelect for older usages
            if (onChange) onChange(d)
            else if (onSelect) onSelect(d)
            setOpen(false)
          }}
          disabled={(date) => {
            if (minDate && date < minDate) return true
            if (maxDate && date > maxDate) return true
            return false
          }}
          initialFocus
        />
        <div className="border-t p-2 text-xs text-muted-foreground text-center">
          Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">T</kbd> for today • <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Esc</kbd> to close
        </div>
      </PopoverContent>
    </Popover>
  )
}
