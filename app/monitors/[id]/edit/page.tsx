import EditMonitorForm from './EditMonitorForm'
import { connection } from 'next/server'

export const instant = false

export default async function EditMonitorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await connection()

  const { id } = await params

  return <EditMonitorForm monitorId={id} />
}