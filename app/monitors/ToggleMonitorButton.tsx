'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Props = {
  monitorId: string
  isActive: boolean
}

export default function ToggleMonitorButton({
  monitorId,
  isActive,
}: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleToggle() {
    setLoading(true)

    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { error } = await supabase
      .from('monitors')
      .update({
        is_active: !isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', monitorId)
      .eq('user_id', user.id)

    if (error) {
      alert(`状態の変更に失敗しました：${error.message}`)
      setLoading(false)
      return
    }

    router.refresh()
  }

  return (
    <button onClick={handleToggle} disabled={loading}>
      {loading
        ? '変更中...'
        : isActive
          ? '無効にする'
          : '有効にする'}
    </button>
  )
}