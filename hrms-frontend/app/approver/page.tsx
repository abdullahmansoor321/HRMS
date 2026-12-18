import { redirect } from 'next/navigation'

export default function ApproverCompatibilityPage() {
    redirect('/inbox?scope=direct')
}
