import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import DeleteMonitorButton from './DeleteMonitorButton'
import ToggleMonitorButton from './ToggleMonitorButton'
import CheckMonitorButton from './CheckMonitorButton'

export const instant = false
export default async function MonitorsPage() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: monitors, error } = await supabase
    .from('monitors')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return <p>監視対象の取得に失敗しました。</p>
  }

  return (
    <main style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1>監視対象一覧</h1>

      <div style={{ margin: '24px 0' }}>
        <Link href="/monitors/new">
          ＋ 監視対象を追加
        </Link>
      </div>

      {monitors.length === 0 ? (
        <p>監視対象はまだ登録されていません。</p>
      ) : (
        <div>
          {monitors.map((monitor) => (
            <div
              key={monitor.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '16px',
              }}
            >
              <h2>{monitor.name}</h2>

              <p>URL：{monitor.url}</p>

              <p>
                種類：
                {monitor.monitor_type === 'website'
                  ? 'Webサイト'
                  : 'API'}
              </p>

              <p>監視間隔：{monitor.interval_minutes}分</p>

              <p>
                状態：
                {monitor.is_active ? '有効' : '無効'}
              </p>
              <CheckMonitorButton monitorId={monitor.id} />
                    <Link
                    href={`/monitors/${monitor.id}/edit`}
                    style={{
                        display: 'inline-block',
                        marginRight: '12px',
                    }}
                    >
                    編集
                    </Link>
              <ToggleMonitorButton
                monitorId={monitor.id}
                isActive={monitor.is_active}
              />
              <DeleteMonitorButton monitorId={monitor.id} />
            </div>
          ))}
        </div>
      )}
    </main>
  )
}