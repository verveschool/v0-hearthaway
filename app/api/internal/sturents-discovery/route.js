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
    const summary = await client.summary()
    if (!Array.isArray(summary)) throw Error('Invalid summary')
    return Response.json({accounts:summary},{headers:{'Cache-Control':'no-store'}})
  } catch(e) { return Response.json({error:e.message},{status:503,headers:{'Cache-Control':'no-store'}}) }
}
