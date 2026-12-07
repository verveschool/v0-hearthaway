import { createClient } from '@supabase/supabase-js'

const headers = {
  'Cache-Control': 'private, no-store',
  'Access-Control-Allow-Origin': 'https://app.hearthaway.com',
  'Access-Control-Allow-Headers': 'Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  Vary: 'Origin',
}
const directory = 'https://firestore.googleapis.com/v1/projects/astral-thunder-kf6jr/databases/ai-studio-7b4966a7-1d3f-4ab2-bcc5-924d7c1e1515/documents/leadOwnerDirectory?pageSize=1&mask.fieldPaths=displayName'

export function OPTIONS() {
  return new Response(null, { status: 204, headers })
}

export async function GET(request: Request) {
  const reply = (body: unknown, status = 200) => Response.json(body, { headers, status })
  const authorization = request.headers.get('authorization')
  if (!authorization || !/^Bearer [\w.-]+$/.test(authorization)) return reply({ error: 'Sign in to the ERP.' }, 401)
  const params = new URL(request.url).searchParams
  const kind = params.get('kind') ?? 'enquiry'
  const page = Number(params.get('page') ?? 0)
  if (!['enquiry', 'profile', 'booking'].includes(kind) || !Number.isSafeInteger(page) || page < 0 || page > 100000) {
    return reply({ error: 'Invalid request.' }, 400)
  }
  try {
    // The ERP's directory list rule requires an active, approved internal operator.
    const permission = await fetch(directory, { headers: { Authorization: authorization }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) })
    if (!permission.ok) return reply({ error: 'ERP access check failed.' }, [401,403].includes(permission.status) ? permission.status : 503)
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return reply({ error: 'Website intake unavailable.' }, 503)
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await db.from('erp_student_activity')
      .select('source_id,account_id,updated_at,details').eq('kind',kind)
      .order('updated_at',{ ascending:false }).order('source_id').range(page * 25, page * 25 + 25)
    if (error) return reply({ error: 'Website intake unavailable.' }, 503)
    return reply({ rows: data.slice(0,25), more: data.length > 25 })
  } catch {
    return reply({ error: 'Website intake unavailable.' }, 503)
  }
}
