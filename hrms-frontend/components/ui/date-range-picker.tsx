"use client"

import * as React from "react"
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, addMonths, subMonths, isWithinInterval, isBefore, isAfter } from "date-fns"
import { CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DateRangePickerProps {
  startDate: Date
  endDate: Date
  onStartDateChange: (date: Date) => void
  onEndDateChange: (date: Date) => void
  onApply?: () => void
  className?: string
  maxDate?: Date
  autoApply?: boolean
}

type SelectionPhase = "start" | "end" | "complete"

export function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onApply,
  className,
  maxDate = new Date(),
  autoApply = false,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [viewMonth, setViewMonth] = React.useState(startDate)
  const [tempStart, setTempStart] = React.useState<Date | null>(startDate)
  const [tempEnd, setTempEnd] = React.useState<Date | null>(endDate)
  const [hoverDate, setHoverDate] = React.useState<Date | null>(null)
  const [selectionPhase, setSelectionPhase] = React.useState<SelectionPhase>("complete")

  // Sync with external props when popover opens
  React.useEffect(() => {
    if (open) {
      setTempStart(startDate)
      setTempEnd(endDate)
      setViewMonth(startDate)
      setSelectionPhase("complete")
    }
  }, [open, startDate, endDate])

  const presets = [
    { label: "Today", days: 0 },
    { label: "Last 7 days", days: 7 },
    { label: "Last 14 days", days: 14 },
    { label: "Last 30 days", days: 30 },
    { label: "Last 60 days", days: 60 },
    { label: "Last 90 days", days: 90 },
  ]

  const handlePreset = (days: number) => {
    const end = maxDate ? (maxDate < new Date() ? maxDate : new Date()) : new Date()
    const start = days === 0 ? end : subDays(end, days)

    setTempStart(start)
    setTempEnd(end)
    setSelectionPhase("complete")

    if (autoApply) {
      onStartDateChange(start)
      onEndDateChange(end)
      onApply?.()
      setOpen(false)
    }
  }

  const handleDayClick = (day: Date) => {
    if (selectionPhase === "complete" || selectionPhase === "start") {
      // Starting new selection
      setTempStart(day)
      setTempEnd(null)
      setSelectionPhase("end")
    } else if (selectionPhase === "end") {
      // Completing selection
      if (tempStart && isBefore(day, tempStart)) {
        // Clicked before start, make this the new start
        setTempEnd(tempStart)
        setTempStart(day)
      } else {
        setTempEnd(day)
      }
      setSelectionPhase("complete")

      // Apply if autoApply is enabled
      if (autoApply && tempStart) {
        const finalStart = isBefore(day, tempStart) ? day : tempStart
        const finalEnd = isBefore(day, tempStart) ? tempStart : day
        onStartDateChange(finalStart)
        onEndDateChange(finalEnd)
        onApply?.()
        setOpen(false)
      }
    }
  }

  const handleApply = () => {
    if (tempStart && tempEnd) {
      onStartDateChange(tempStart)
      onEndDateChange(tempEnd)
      onApply?.()
      setOpen(false)
    }
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    const today = new Date()
    const sevenDaysAgo = subDays(today, 7)
    onStartDateChange(sevenDaysAgo)
    onEndDateChange(today)
    onApply?.()
  }

  const isPresetActive = (days: number) => {
    if (!tempStart || !tempEnd) return false
    const end = maxDate ? (maxDate < new Date() ? maxDate : new Date()) : new Date()
    const presetStart = days === 0 ? end : subDays(end, days)
    return isSameDay(tempStart, presetStart) && isSameDay(tempEnd, end)
  }

  // Generate calendar days for a month
  const getCalendarDays = (month: Date) => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 })
    return eachDayOfInterval({ start, end })
  }

  // Check if day is in selection range (including hover preview)
  const isInRange = (day: Date) => {
    if (selectionPhase === "end" && tempStart && hoverDate) {
      const rangeStart = isBefore(hoverDate, tempStart) ? hoverDate : tempStart
      const rangeEnd = isBefore(hoverDate, tempStart) ? tempStart : hoverDate
      return isWithinInterval(day, { start: rangeStart, end: rangeEnd })
    }
    if (tempStart && tempEnd) {
      return isWithinInterval(day, { start: tempStart, end: tempEnd })
    }
    return false
  }

  const isRangeStart = (day: Date) => tempStart && isSameDay(day, tempStart)
  const isRangeEnd = (day: Date) => tempEnd && isSameDay(day, tempEnd)

  const renderMonth = (monthDate: Date) => {
    const days = getCalendarDays(monthDate)
    const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

    return (
      <div className="p-3">
        {/* Month Header */}
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-accent transition-colors"
            onClick={() => setViewMonth(subMonths(viewMonth, 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold">
            {format(monthDate, "MMMM yyyy")}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-accent transition-colors"
            onClick={() => setViewMonth(addMonths(viewMonth, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Week Day Headers */}
        <div className="grid grid-cols-7 mb-2">
          {weekDays.map((day) => (
            <div
              key={day}
              className="h-8 flex items-center justify-center text-xs font-medium text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {days.map((day, idx) => {
            const isCurrentMonth = isSameMonth(day, monthDate)
            const isDisabled = isAfter(day, maxDate)
            const isSelected = isRangeStart(day) || isRangeEnd(day)
            const inRange = isInRange(day)
            const isStartDay = isRangeStart(day)
            const isEndDay = isRangeEnd(day)
            const isTodayDate = isToday(day)

            return (
              <div
                key={idx}
                className={cn(
                  "relative h-9 flex items-center justify-center",
                  // Range background
                  inRange && !isSelected && "bg-primary/10",
                  // Range start rounded left
                  isStartDay && tempEnd && "bg-primary/10 rounded-l-full",
                  // Range end rounded right
                  isEndDay && tempStart && "bg-primary/10 rounded-r-full",
                )}
              >
                <button
                  disabled={isDisabled}
                  className={cn(
                    "h-8 w-8 rounded-full text-sm font-medium transition-all duration-150",
                    "hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary/20",
                    !isCurrentMonth && "text-muted-foreground/40",
                    isDisabled && "opacity-30 cursor-not-allowed hover:bg-transparent",
                    isSelected && "bg-primary text-primary-foreground hover:bg-primary/90",
                    isTodayDate && !isSelected && "border-2 border-primary/50",
                    !isSelected && isCurrentMonth && "hover:bg-accent",
                  )}
                  onClick={() => !isDisabled && handleDayClick(day)}
                  onMouseEnter={() => selectionPhase === "end" && setHoverDate(day)}
                  onMouseLeave={() => setHoverDate(null)}
                >
                  {format(day, "d")}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "justify-start text-left font-normal h-10 min-w-[280px] group",
            "transition-all duration-200 hover:border-primary/50 hover:shadow-sm",
            className
          )}
        >
          <CalendarIcon className={cn(
            "mr-2 h-4 w-4 text-muted-foreground transition-all duration-200",
            open && "text-primary"
          )} />
          <span className="flex-1 text-sm">
            {format(startDate, "MMM d, yyyy")} – {format(endDate, "MMM d, yyyy")}
          </span>
          <X
            className={cn(
              "h-4 w-4 text-muted-foreground hover:text-foreground transition-opacity duration-200",
              "opacity-0 group-hover:opacity-100"
            )}
            onClick={handleClear}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 shadow-xl border-border/50"
        align="start"
        sideOffset={8}
      >
        <div className="flex">
          {/* Presets Sidebar */}
          <div className="w-36 border-r bg-muted/30 p-2 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground px-2 py-1.5">
              Quick Select
            </p>
            {presets.map((preset) => (
              <button
                key={preset.label}
                className={cn(
                  "w-full text-left px-3 py-2 text-sm rounded-md transition-all duration-150",
                  isPresetActive(preset.days)
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-foreground hover:bg-accent"
                )}
                onClick={() => handlePreset(preset.days)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Calendars */}
          <div className="flex">
            {renderMonth(viewMonth)}
            {renderMonth(addMonths(viewMonth, 1))}
          </div>
        </div>

        {/* Footer with selection status and Apply button */}
        <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
          <div className="flex items-center gap-2">
            {selectionPhase === "end" ? (
              <span className="text-sm text-muted-foreground animate-pulse">
                Select end date...
              </span>
            ) : tempStart && tempEnd ? (
              <span className="text-sm text-muted-foreground">
                {format(tempStart, "MMM d")} – {format(tempEnd, "MMM d, yyyy")}
              </span>
            ) : null}
          </div>

          {!autoApply && (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleApply}
                disabled={!tempStart || !tempEnd || selectionPhase !== "complete"}
              >
                Apply
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
