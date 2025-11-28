import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'
import { startOfDay, endOfDay, format } from 'date-fns'
import { DepartmentSummary } from '@/types/api'

export function useDepartmentSummary(date?: string) {
    const supabase = createClient()
    const targetDate = date ? new Date(date) : new Date()
    const dateStr = format(targetDate, 'yyyy-MM-dd')

    const { data: departments, isLoading, error } = useQuery({
        queryKey: ['department-summary', dateStr],
        queryFn: async () => {
            // 1. Fetch all departments
            const { data: depts, error: deptError } = await supabase
                .from('Departments')
                .select('department_id, department_name')

            if (deptError) throw deptError

            // 2. Fetch all active employees with their department
            const { data: employees, error: empError } = await supabase
                .from('Employees')
                .select('employee_id, department_id')
                .eq('is_active', true)

            if (empError) throw empError

            // 3. Fetch today's attendance events
            const start = startOfDay(targetDate).toISOString()
            const end = endOfDay(targetDate).toISOString()

            const { data: events, error: eventsError } = await supabase
                .from('AttendanceEvents')
                .select('employee_id, event_type, event_timestamp')
                .gte('event_timestamp', start)
                .lte('event_timestamp', end)

            if (eventsError) throw eventsError

            // 4. Aggregate data by department
            const deptMap = new Map<number, DepartmentSummary>()

            // Initialize map with departments
            depts?.forEach(d => {
                deptMap.set(d.department_id, {
                    department_id: d.department_id,
                    department_name: d.department_name,
                    total_employees: 0,
                    present_today: 0,
                    absent_today: 0,
                    late_count: 0,
                    avg_worked_hours: 0,
                    violations_count: 0
                })
            })

            // Group employees by department
            const empDeptMap = new Map<number, number>() // employee_id -> department_id
            employees?.forEach(e => {
                if (e.department_id && deptMap.has(e.department_id)) {
                    const summary = deptMap.get(e.department_id)!
                    summary.total_employees++
                    empDeptMap.set(e.employee_id, e.department_id)
                }
            })

            // Process events to calculate presence and hours
            const presentEmployees = new Set<number>()
            const empEvents = new Map<number, any[]>()

            events?.forEach(e => {
                if (e.event_type === 'CHECK_IN') {
                    presentEmployees.add(e.employee_id)
                }

                if (!empEvents.has(e.employee_id)) {
                    empEvents.set(e.employee_id, [])
                }
                empEvents.get(e.employee_id)?.push(e)
            })

            // Update presence counts
            presentEmployees.forEach(empId => {
                const deptId = empDeptMap.get(empId)
                if (deptId && deptMap.has(deptId)) {
                    deptMap.get(deptId)!.present_today++
                }
            })

            // Calculate hours per employee and aggregate to department
            const deptHours = new Map<number, { total: number, count: number }>()

            empEvents.forEach((evts, empId) => {
                const deptId = empDeptMap.get(empId)
                if (!deptId || !deptMap.has(deptId)) return

                // Calculate hours for this employee
                evts.sort((a, b) => new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime())

                let workedMs = 0
                let lastCheckIn: Date | null = null

                evts.forEach(e => {
                    if (e.event_type === 'CHECK_IN') {
                        lastCheckIn = new Date(e.event_timestamp)
                    } else if (e.event_type === 'CHECK_OUT' && lastCheckIn) {
                        workedMs += new Date(e.event_timestamp).getTime() - lastCheckIn.getTime()
                        lastCheckIn = null
                    }
                })

                if (workedMs > 0) {
                    const hours = workedMs / (1000 * 60 * 60)

                    if (!deptHours.has(deptId)) {
                        deptHours.set(deptId, { total: 0, count: 0 })
                    }
                    const dh = deptHours.get(deptId)!
                    dh.total += hours
                    dh.count++
                }
            })

            // Finalize department summaries
            deptMap.forEach(summary => {
                summary.absent_today = summary.total_employees - summary.present_today

                const hoursData = deptHours.get(summary.department_id)
                if (hoursData && hoursData.count > 0) {
                    summary.avg_worked_hours = Number((hoursData.total / hoursData.count).toFixed(1))
                }
            })

            return Array.from(deptMap.values())
        },
    })

    return {
        departments,
        isLoading,
        error,
    }
}
