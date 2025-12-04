'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PlusCircle, FileText, Clock, AlertCircle } from 'lucide-react'

export function QuickActions() {
    return (
        <Card className="w-full shadow-sm h-full">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 h-full justify-between">
                <div>
                    <p className="text-xs text-muted-foreground">Common tasks</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button variant="ghost" size="sm" className="justify-start gap-2">
                            <PlusCircle className="h-4 w-4 text-blue-600" />
                            Request Missing Entry
                        </Button>

                        <Button variant="ghost" size="sm" className="justify-start gap-2">
                            <FileText className="h-4 w-4 text-indigo-600" />
                            View Requests
                        </Button>

                        <Button variant="ghost" size="sm" className="justify-start gap-2">
                            <Clock className="h-4 w-4 text-emerald-600" />
                            Attendance History
                        </Button>

                        <Button variant="ghost" size="sm" className="justify-start gap-2">
                            <AlertCircle className="h-4 w-4 text-rose-600" />
                            Missing Entry Help
                        </Button>
                    </div>
                </div>
                <div className="text-xs text-muted-foreground">
                    <p>If you forgot to check in/out, use these actions to quickly submit a correction.</p>
                </div>
            </CardContent>
        </Card>
    )
}
