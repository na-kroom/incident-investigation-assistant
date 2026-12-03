'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Props = {
  monitorId: string
}

export default function DeleteMonitorButton({ monitorId }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    const confirmed = window.confirm(
      'この監視対象を削除してもよろしいですか？'
    )

    if (!confirmed) return

    setLoading(true)

    const supabase = createClient()

    const { error } = await supabase
      .from('monitors')
      .delete()
      .eq('id', monitorId)

        if (error) {
        console.error('削除エラー:', error)
        alert(`削除に失敗しました: ${error.message}`)
        setLoading(false)
        return
        }
    router.refresh()
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      style={{
        backgroundColor: '#dc2626',
        color: 'white',
        padding: '8px 16px',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
    >
      {loading ? '削除中...' : '削除'}
    </button>
  )
}