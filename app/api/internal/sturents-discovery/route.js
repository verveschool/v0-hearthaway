import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { sturentsClient } from '../../../../scripts/partner-import/adapters/sturents-client.mjs'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60
export async function GET(request) {
  const secret = process.env.HFS_DISCOVERY_SECRET
  const expected = Buffer.from('Bearer ' + (secret || ''))
  const supplied = Buffer.from(request.headers.get('authorization') || '')
  if (!secret || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return Response.json({error:'Unauthorized'}, {status:401})
  const db = createClient(process.env.ACCOMMODATION_SUPABASE_URL, process.env.ACCOMMODATION_SUPABASE_SECRET_KEY || process.env.ACCOMMODATION_SUPABASE_SERVICE_ROLE_KEY, {auth:{persistSession:false}})
  const requestGate = {
    async claim(fingerprint) { const {data,error} = await db.rpc('ha_claim_sturents_request',{fingerprint}); if (error) throw Error('Gate failed'); return data === true },
    async defer(fingerprint,retryUntil) { const {error} = await db.rpc('ha_defer_sturents_request',{fingerprint,retry_until:retryUntil}); if(error) throw Error('Backoff failed') }
  }
  try {
    const client = sturentsClient({channel:process.env.STURENTS_CHANNEL_ID,key:process.env.STURENTS_CHANNEL_KEY,requestGate,timeoutMs:15000})
    const url = new URL(request.url)
    if (url.searchParams.get('refresh') === 'yes') {
      if (!process.env.CRON_SECRET) throw Error('Missing sync authentication')
      const sync = await fetch('https://www.hearthaway.com/api/cron/homes-for-students', {
        headers: { authorization: 'Bearer ' + process.env.CRON_SECRET }, cache: 'no-store'
      })
      return new Response(await sync.text(), { status: sync.status, headers: { 'content-type':'application/json', 'cache-control':'no-store' } })
    }
    const landlord = url.searchParams.get('landlord')
    if (landlord) {
      if (!['P2G6OJWQ90', '16YJ416Q85'].includes(landlord)) return Response.json({error:'Unsupported account'}, {status:400})
      const page = Number(url.searchParams.get('page') || '1')
      if (!Number.isSafeInteger(page) || page < 1 || page > 1000) return Response.json({error:'Invalid page'}, {status:400})
      const result = await client.properties(landlord, page)
      return Response.json(result, {headers:{'Cache-Control':'no-store'}})
    }
    const summary = await client.summary()
    if (!Array.isArray(summary)) throw Error('Invalid summary')
    return Response.json({accounts:summary},{headers:{'Cache-Control':'no-store'}})
  } catch(e) { return Response.json({error:e.message},{status:503,headers:{'Cache-Control':'no-store'}}) }
}

export async function POST(request) {
  const secret = process.env.HFS_DISCOVERY_SECRET
  const expected = Buffer.from('Bearer ' + (secret || ''))
  const supplied = Buffer.from(request.headers.get('authorization') || '')
  if (!secret || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return Response.json({error:'Unauthorized'}, {status:401})
  try {
    const input = await request.json()
    const db = createClient(process.env.ACCOMMODATION_SUPABASE_URL, process.env.ACCOMMODATION_SUPABASE_SECRET_KEY || process.env.ACCOMMODATION_SUPABASE_SERVICE_ROLE_KEY, {auth:{persistSession:false}})
    const {data,error} = await db.rpc('ha_stage_sturents_discovery',{landlord:input.landlord,page:input.page})
    if(error) return Response.json({error:'Could not stage page'},{status:503})
    return Response.json({snapshot:data},{headers:{'Cache-Control':'no-store'}})
  } catch { return Response.json({error:'Invalid capture'},{status:400}) }
}
