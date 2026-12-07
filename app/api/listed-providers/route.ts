import { listedProviderInventory } from '@/app/accommodation/catalogue-server'

export const dynamic = 'force-static'
export const revalidate = 300

export async function GET() {
  return Response.json(Object.keys(await listedProviderInventory()))
}
