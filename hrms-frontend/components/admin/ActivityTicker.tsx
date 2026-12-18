'use client'

import { useId, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { ErrorBanner, SectionPanel, StatusPill } from '@/components/dashboard/OverviewPrimitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminActivityFeed } from '@/hooks/useAdminActivityFeed'

export function ActivityTicker() {
    const searchId = useId()
    const [search, setSearch] = useState('')
    const { activities, hasData, isLoading, isFetching, error, refetch } = useAdminActivityFeed()
    const query = search.trim().toLocaleLowerCase()
    const filteredActivities = activities.filter(
        (activity) =>
            !query
            || activity.employee_name.toLocaleLowerCase().includes(query)
            || activity.employee_email.toLocaleLowerCase().includes(query),
    )
    const refreshLabel = error && !hasData ? 'Retry activity feed' : 'Refresh'

    return (
        <SectionPanel
            headingId="recent-activity-heading"
            title="Recent activity"
            subtitle="Latest 100 events · PKT"
            action={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isFetching}
                    onClick={() => void refetch()}
                >
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    {refreshLabel}
                </Button>
            }
        >
            <div aria-busy={isLoading}>
                <div className="border-b border-border bg-muted/25 px-5 py-3">
                    <label htmlFor={searchId} className="relative block">
                        <span className="sr-only">Search activity</span>
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <Input
                            id={searchId}
                            type="search"
                            aria-label="Search activity"
                            className="h-9 pl-9 text-xs"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Employee name or email"
                        />
                    </label>
                </div>

                {isLoading ? (
                    <div role="status" aria-label="Loading recent activity" className="space-y-3 p-5">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                ) : error && !hasData ? (
                    <ErrorBanner message="Could not load today's recorded events." />
                ) : (
                    <>
                        {error && (
                            <ErrorBanner message="Showing saved activity. Could not refresh recorded events." />
                        )}
                        {filteredActivities.length === 0 ? (
                            <p role="status" className="px-5 py-6 text-sm text-muted-foreground">
                                {activities.length === 0
                                    ? 'No attendance events recorded today.'
                                    : 'No events match this search.'}
                            </p>
                        ) : (
                            <ol className="divide-y divide-border">
                                {filteredActivities.map((activity) => {
                                    const label = activity.event_type === 'CHECK_IN' ? 'Checked in' : 'Checked out'
                                    const isIn = activity.event_type === 'CHECK_IN'

                                    return (
                                        <li
                                            key={activity.event_id}
                                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 hover:bg-muted/25"
                                        >
                                            <div className="min-w-0" title={activity.employee_email}>
                                                <p className="truncate text-sm font-medium text-foreground">{activity.employee_name}</p>
                                                <p className="truncate text-xs text-muted-foreground">{activity.employee_email}</p>
                                            </div>
                                            <div className="flex items-center gap-2.5 text-xs">
                                                <StatusPill tone={isIn ? 'positive' : 'neutral'} dot>
                                                    {label}
                                                </StatusPill>
                                                <time
                                                    dateTime={activity.event_timestamp}
                                                    aria-label={`${activity.formatted_date} ${activity.formatted_time} PKT`}
                                                    title={`${activity.formatted_date} at ${activity.formatted_time} PKT`}
                                                    className="rounded border border-border bg-muted px-2 py-0.5 font-mono tabular-nums text-foreground"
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
            </div>
        </SectionPanel>
    )
}
