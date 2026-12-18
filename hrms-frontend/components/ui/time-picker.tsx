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
  ariaLabel?: string
  currentTime?: string
  disabled?: boolean
  className?: string
}

export function TimePicker({
  value,
  onChange,
  placeholder = "Pick a time",
  ariaLabel,
  currentTime,
  disabled = false,
  className,
}: TimePickerProps) {
  // Validate and parse time value safely
  const parseTimeValue = (timeStr?: string): [number, number] => {
    if (!timeStr || typeof timeStr !== 'string') {
      return [9, 0] // default
    }

    // Accept formats: "HH:mm", "H:mm", "h:mm AM/PM", "hh:mmAM" etc.
    const ampmMatch = timeStr.match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/)
    if (!ampmMatch) {
      return [9, 0]
    }

    let h = parseInt(ampmMatch[1], 10)
    const m = parseInt(ampmMatch[2], 10)
    const ampm = ampmMatch[3]

    if (ampm) {
      const upper = ampm.toUpperCase()
      if (upper === 'AM') {
        if (h === 12) h = 0
      } else {
        if (h < 12) h = h + 12
      }
    }

    // Validate ranges
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      return [9, 0]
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

  // --- 12-hour UI helpers ---
  const getDisplayHour = (h: number) => (h % 12) || 12
  const getPeriod = (h: number) => (h >= 12 ? 'PM' : 'AM')

  const setDisplayHourAndPeriod = (displayHour: number, period: 'AM' | 'PM') => {
    // Convert 12-hour (1-12 + period) to 0-23
    const normalized = displayHour % 12
    const newHours = period === 'PM' ? (normalized + 12) : normalized
    handleTimeSelect(newHours === 24 ? 12 : newHours, minutes)
  }

  const togglePeriod = (period: 'AM' | 'PM') => {
    const currentPeriod = getPeriod(hours)
    if (currentPeriod === period) return
    // Flip by adding/subtracting 12
    const newHours = hours >= 12 ? hours - 12 : hours + 12
    handleTimeSelect(newHours, minutes)
  }

  const incrementHours = () => {
    const newHours = (hours + 1) % 24
    handleTimeSelect(newHours, minutes)
  }

  const decrementHours = () => {
    const newHours = hours === 0 ? 23 : hours - 1
    handleTimeSelect(newHours, minutes)
  }

  // Use 1-minute resolution for smoother control
  const incrementMinutes = () => {
    const newMinutes = (minutes + 1) % 60
    handleTimeSelect(hours, newMinutes)
  }

  const decrementMinutes = () => {
    const newMinutes = minutes === 0 ? 59 : Math.max(0, minutes - 1)
    handleTimeSelect(hours, newMinutes)
  }

  const setNow = () => {
    const now = new Date()
    const [hour, minute] = currentTime ? parseTimeValue(currentTime) : [now.getHours(), now.getMinutes()]
    handleTimeSelect(hour, minute)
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
          aria-label={ariaLabel && value ? ariaLabel + ': ' + formatDisplayTime(hours, minutes) : ariaLabel}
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
            {/* Hours (12-hour input) */}
            <div className="flex flex-col items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={incrementHours}
                aria-label="Increase hour"
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={1}
                max={12}
                value={getDisplayHour(hours)}
                onChange={(e) => {
                  const dh = Math.min(12, Math.max(1, parseInt(e.target.value) || 1))
                  const period = getPeriod(hours)
                  setDisplayHourAndPeriod(dh, period)
                }}
                onWheel={(e) => {
                  e.preventDefault()
                  if (e.deltaY < 0) incrementHours()
                  else decrementHours()
                }}
                aria-label="Hours (1-12)"
                className="w-16 text-center h-12 text-lg font-semibold transition-all duration-200 focus:ring-2 focus:ring-primary"
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={decrementHours}
                aria-label="Decrease hour"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>

            <span className="text-2xl font-bold text-muted-foreground" aria-hidden="true">:</span>

            {/* Minutes (1-minute resolution) */}
            <div className="flex flex-col items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-12 p-0 hover:bg-accent transition-colors duration-200"
                onClick={incrementMinutes}
                aria-label="Increase minutes"
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={0}
                max={59}
                step={1}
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
                aria-label="Decrease minutes"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>

            {/* AM/PM toggle */}
            <div className="flex flex-col items-center gap-1 ml-3">
              <div className="grid grid-cols-2 gap-1">
                <Button
                  size="sm"
                  variant={getPeriod(hours) === 'AM' ? 'default' : 'ghost'}
                  onClick={() => togglePeriod('AM')}
                  className="h-8 px-3 text-sm"
                  aria-pressed={getPeriod(hours) === 'AM'}
                >
                  AM
                </Button>
                <Button
                  size="sm"
                  variant={getPeriod(hours) === 'PM' ? 'default' : 'ghost'}
                  onClick={() => togglePeriod('PM')}
                  className="h-8 px-3 text-sm"
                  aria-pressed={getPeriod(hours) === 'PM'}
                >
                  PM
                </Button>
              </div>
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
