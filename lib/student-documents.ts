import { createClient } from '@supabase/supabase-js'

// Private binary objects stay in the existing bucket. Metadata and ownership live in Firestore.
function bucket() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw Error('Document storage unavailable')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from(
    'student-documents',
  )
}
export async function studentDocumentUrl(uid: string, path: string) {
  if (!path.startsWith(uid + '/') || !/^[-a-zA-Z0-9_.]+$/.test(path.slice(uid.length + 1)))
    throw Error('Invalid document path')
  return bucket().createSignedUrl(path, 300)
}
export async function uploadDocument(
  uid: string,
  name: string,
  file: File,
  save: (path: string) => Promise<void>,
) {
  if (!/^[-a-zA-Z0-9_.]+$/.test(name)) throw Error('Invalid name')
  const path = uid + '/' + crypto.randomUUID() + '-' + name
  const storage = bucket()
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw Error('Upload failed')
  try {
    await save(path)
  } catch (e) {
    await storage.remove([path])
    throw e
  }
}
