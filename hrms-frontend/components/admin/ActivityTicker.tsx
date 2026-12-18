'use client'

import { useId, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'

export function ActivityTicker() {
    const searchId = useId()
    const [search, setSearch] = useState('')
    const { activities, hasData, isLoading, isFetching, error, refetch } = useAdminActivityFeed()
    const query = search.trim().toLocaleLowerCase()
    const filteredActivities = activities.filter(activity =>
        !query
        || activity.employee_name.toLocaleLowerCase().includes(query)
        || activity.employee_email.toLocaleLowerCase().includes(query),
    )
    const refreshLabel = error && !hasData ? 'Retry activity feed' : 'Refresh'

    return (
        <section aria-labelledby="recent-activity-heading" aria-busy={isLoading} className="space-y-4">
            <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 id="recent-activity-heading" className="text-lg font-semibold tracking-tight">Recent activity</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Latest 100 recorded events · times shown in PKT
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 shrink-0"
                    disabled={isFetching}
                    onClick={() => void refetch()}
                >
                    <RefreshCw aria-hidden="true" className="size-4" />
                    {refreshLabel}
                </Button>
            </header>
            <label htmlFor={searchId} className="block w-full max-w-md text-sm font-medium">
                Search activity
                <Input
                    id={searchId}
                    type="search"
                    className="mt-1.5 min-h-11"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Employee name or email"
                />
            </label>

            {isLoading ? (
                <div role="status" aria-label="Loading recent activity" className="space-y-3 border-y border-border py-4">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                </div>
            ) : error && !hasData ? (
                <div className="border-y border-border py-4">
                    <p role="status" className="text-sm text-attendance-warning">
                        Could not load today&apos;s recorded events.
                    </p>
                </div>
            ) : (
                <>
                    {error && (
                        <p role="status" className="border-y border-border py-3 text-sm text-attendance-warning">
                            Showing saved activity. Could not refresh recorded events.
                        </p>
                    )}
                    {filteredActivities.length === 0 ? (
                        <p role="status" className="border-y border-border py-5 text-sm text-muted-foreground">
                            {activities.length === 0
                                ? 'No attendance events recorded today.'
                                : 'No events match this search.'}
                        </p>
                    ) : (
                        <ol className="divide-y divide-border border-y border-border">
                            {filteredActivities.map(activity => {
                                const label = activity.event_type === 'CHECK_IN' ? 'Checked in' : 'Checked out'

                                return (
                                    <li key={activity.event_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                                        <div className="min-w-0" title={activity.employee_email}>
                                            <p className="truncate text-sm font-medium">{activity.employee_name}</p>
                                            <p className="truncate text-xs text-muted-foreground">{activity.employee_email}</p>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs sm:gap-3">
                                            <span className={activity.event_type === 'CHECK_IN' ? 'text-attendance-positive' : 'text-muted-foreground'}>
                                                {label}
                                            </span>
                                            <time
                                                dateTime={activity.event_timestamp}
                                                aria-label={`${activity.formatted_date} ${activity.formatted_time} PKT`}
                                                title={`${activity.formatted_date} at ${activity.formatted_time} PKT`}
                                                className="rounded bg-muted px-1.5 py-1 font-mono tabular-nums text-muted-foreground"
                                            >
                                                {activity.formatted_time}
                                            </time>
                                        </div>
                                    </li>
                                )
                            })}
                        </ol>
                    )}
                </>
            )}
        </section>
    )
}
