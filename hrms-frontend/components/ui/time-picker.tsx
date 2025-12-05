"use client"

import * as React from "react"
import { Clock, ChevronUp, ChevronDown } from "lucide-react"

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

  const incrementHours = () => {
    const newHours = (hours + 1) % 24
    handleTimeSelect(newHours, minutes)
  }

  const decrementHours = () => {
    const newHours = hours === 0 ? 23 : hours - 1
    handleTimeSelect(newHours, minutes)
  }

  const incrementMinutes = () => {
    const newMinutes = (minutes + 5) % 60
    handleTimeSelect(hours, newMinutes)
  }

  const decrementMinutes = () => {
    const newMinutes = minutes === 0 ? 55 : Math.max(0, minutes - 5)
    handleTimeSelect(hours, newMinutes)
  }

  const setNow = () => {
    const now = new Date()
    handleTimeSelect(now.getHours(), now.getMinutes())
    setOpen(false)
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
  ]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal h-10",
            "transition-all duration-200 hover:border-primary/50 hover:shadow-sm",
            !value && "text-muted-foreground",
            className
          )}
        >
          <Clock className={cn(
            "mr-2 h-4 w-4 text-gray-400 transition-all duration-200",
            open && "scale-110 text-primary rotate-12"
          )} />
          {value ? formatDisplayTime(hours, minutes) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-72 p-4",
          "animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200"
        )}
        align="start"
      >
        <div className="space-y-4">
          {/* Manual input with increment/decrement */}
          <div className="flex items-center justify-center gap-3">
            {/* Hours */}
            <div className="flex flex-col items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={incrementHours}
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={0}
                max={23}
                value={hours}
                onChange={(e) => {
                  const h = Math.min(23, Math.max(0, parseInt(e.target.value) || 0))
                  handleTimeSelect(h, minutes)
                }}
                onWheel={(e) => {
                  e.preventDefault()
                  if (e.deltaY < 0) incrementHours()
                  else decrementHours()
                }}
                aria-label="Hours (0-23)"
                className="w-16 text-center h-12 text-lg font-semibold transition-all duration-200 focus:ring-2 focus:ring-primary"
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={decrementHours}
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>

            <span className="text-2xl font-bold text-muted-foreground" aria-hidden="true">:</span>

            {/* Minutes */}
            <div className="flex flex-col items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={incrementMinutes}
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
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
                onWheel={(e) => {
                  e.preventDefault()
                  if (e.deltaY < 0) incrementMinutes()
                  else decrementMinutes()
                }}
                aria-label="Minutes (0-59)"
                className="w-16 text-center h-12 text-lg font-semibold transition-all duration-200 focus:ring-2 focus:ring-primary"
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={decrementMinutes}
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Now button */}
          <Button
            variant="outline"
            size="sm"
            className="w-full transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
            onClick={setNow}
          >
            <Clock className="mr-2 h-3 w-3" />
            Now
          </Button>

          {/* Quick select */}
          <div className="border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">Quick select</p>
            <div className="grid grid-cols-3 gap-1.5">
              {quickTimes.map((t) => (
                <Button
                  key={t.label}
                  variant={hours === t.h && minutes === t.m ? "default" : "ghost"}
                  size="sm"
                  className={cn(
                    "text-xs h-8 transition-all duration-200",
                    hours === t.h && minutes === t.m && "shadow-sm"
                  )}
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
