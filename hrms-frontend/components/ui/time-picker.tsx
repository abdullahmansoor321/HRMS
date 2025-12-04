"use client"

import * as React from "react"
import { Clock } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"

interface TimePickerProps {
  value?: string // HH:mm format
  onChange?: (time: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function TimePicker({
  value,
  onChange,
  placeholder = "Pick a time",
  disabled = false,
  className,
}: TimePickerProps) {
  // Validate and parse time value safely
  const parseTimeValue = (timeStr?: string): [number, number] => {
    if (!timeStr || typeof timeStr !== 'string') {
      return [9, 0] // default
    }

    const parts = timeStr.split(':')
    if (parts.length !== 2) {
      return [9, 0] // invalid format
    }

    const h = parseInt(parts[0], 10)
    const m = parseInt(parts[1], 10)

    // Validate parsed values are valid numbers and in valid ranges
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      return [9, 0] // invalid values
    }

    return [h, m]
  }

  const [open, setOpen] = React.useState(false)
  const [hours, setHours] = React.useState(() => {
    const [h] = parseTimeValue(value)
    return h
  })
  const [minutes, setMinutes] = React.useState(() => {
    const [, m] = parseTimeValue(value)
    return m
  })

  React.useEffect(() => {
    // Reset to default if value is falsy
    if (!value) {
      setHours(9)
      setMinutes(0)
      return
    }

    // Validate and parse the time value
    const [h, m] = parseTimeValue(value)
    setHours(h)
    setMinutes(m)
  }, [value])

  const formatTime = (h: number, m: number) => {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
  }

  const formatDisplayTime = (h: number, m: number) => {
    const period = h >= 12 ? 'PM' : 'AM'
    const displayHour = h % 12 || 12
    return `${displayHour}:${m.toString().padStart(2, '0')} ${period}`
  }

  const handleTimeSelect = (h: number, m: number) => {
    setHours(h)
    setMinutes(m)
    onChange?.(formatTime(h, m))
  }

  const quickTimes = [
    { label: '9:00 AM', h: 9, m: 0 },
    { label: '10:00 AM', h: 10, m: 0 },
    { label: '11:00 AM', h: 11, m: 0 },
    { label: '12:00 PM', h: 12, m: 0 },
    { label: '1:00 PM', h: 13, m: 0 },
    { label: '2:00 PM', h: 14, m: 0 },
    { label: '3:00 PM', h: 15, m: 0 },
    { label: '4:00 PM', h: 16, m: 0 },
    { label: '5:00 PM', h: 17, m: 0 },
    { label: '6:00 PM', h: 18, m: 0 },
    { label: '7:00 PM', h: 19, m: 0 },
    { label: '8:00 PM', h: 20, m: 0 },
  ]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal h-10",
            !value && "text-muted-foreground",
            className
          )}
        >
          <Clock className="mr-2 h-4 w-4 text-gray-400" />
          {value ? formatDisplayTime(hours, minutes) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="space-y-3">
          {/* Manual input */}
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={23}
              value={hours}
              onChange={(e) => {
                const h = Math.min(23, Math.max(0, parseInt(e.target.value) || 0))
                handleTimeSelect(h, minutes)
              }}
              aria-label="Hours (0-23)"
              className="w-16 text-center h-9"
            />
            <span className="text-lg font-medium text-gray-400" aria-hidden="true">:</span>
            <Input
              type="number"
              min={0}
              max={59}
              step={5}
              value={minutes.toString().padStart(2, '0')}
              onChange={(e) => {
                const m = Math.min(59, Math.max(0, parseInt(e.target.value) || 0))
                handleTimeSelect(hours, m)
              }}
              aria-label="Minutes (0-59)"
              className="w-16 text-center h-9"
            />
            <Button
              size="sm"
              onClick={() => setOpen(false)}
              className="ml-auto"
            >
              Set
            </Button>
          </div>

          {/* Quick select */}
          <div className="border-t pt-3">
            <p className="text-xs text-gray-500 mb-2">Quick select</p>
            <div className="grid grid-cols-3 gap-1">
              {quickTimes.map((t) => (
                <Button
                  key={t.label}
                  variant={hours === t.h && minutes === t.m ? "default" : "ghost"}
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => {
                    handleTimeSelect(t.h, t.m)
                    setOpen(false)
                  }}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
