// app/usage/page.tsx
// AI 사용량 대시보드 페이지
// Story 4.8: 토큰 사용량 모니터링

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { UsageDashboard } from '@/components/ai/usage-dashboard'

export default async function UsagePage() {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
        redirect('/signin')
    }

    return (
        <div className="container mx-auto py-8">
            <UsageDashboard userId={user.id} />
        </div>
    )
}
