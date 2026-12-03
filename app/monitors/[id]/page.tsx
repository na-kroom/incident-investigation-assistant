'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'



export default function EditMonitorPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [monitorType, setMonitorType] = useState('website')
  const [interval, setInterval] = useState('5')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function fetchMonitor() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { data, error } = await supabase
        .from('monitors')
        .select('*')
        .eq('id', params.id)
        .eq('user_id', user.id)
        .maybeSingle()

      if (error || !data) {
        setMessage('監視対象を取得できませんでした。')
        setLoading(false)
        return
      }

      setName(data.name)
      setUrl(data.url)
      setMonitorType(data.monitor_type)
      setInterval(String(data.interval_minutes))
      setLoading(false)
    }

    fetchMonitor()
  }, [params.id, router, supabase])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')
    setSaving(true)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { data, error } = await supabase
      .from('monitors')
      .update({
        name,
        url,
        monitor_type: monitorType,
        interval_minutes: Number(interval),
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select('id')
      .maybeSingle()

    if (error || !data) {
      setMessage(`更新に失敗しました：${error?.message ?? '対象が見つかりません。'}`)
      setSaving(false)
      return
    }

    router.push('/monitors')
    router.refresh()
  }

  if (loading) {
    return <p>読み込み中...</p>
  }

  return (
    <main style={{ padding: '40px', maxWidth: '600px', margin: '0 auto' }}>
      <h1>監視対象の編集</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">監視対象名</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="url">URL</label>
          <input
            id="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="type">監視タイプ</label>
          <select
            id="type"
            value={monitorType}
            onChange={(e) => setMonitorType(e.target.value)}
          >
            <option value="website">Webサイト</option>
            <option value="api">API</option>
          </select>
        </div>

        <div>
          <label htmlFor="interval">監視間隔</label>
          <select
            id="interval"
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
          >
            <option value="5">5分</option>
            <option value="10">10分</option>
            <option value="15">15分</option>
            <option value="30">30分</option>
          </select>
        </div>

        <button type="submit" disabled={saving}>
          {saving ? '更新中...' : '変更を保存'}
        </button>
      </form>

      {message && <p>{message}</p>}
    </main>
  )
}