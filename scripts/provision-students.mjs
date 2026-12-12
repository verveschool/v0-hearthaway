// Input on stdin: JSON [{id,email,verified}] from the approved website identity export.
// No passwords, hashes, links, or mail. A second run checks existing UID/email pairs.
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { Firestore } from '@google-cloud/firestore'
import { stdin } from 'node:process'
import { text } from 'node:stream/consumers'

async function provision() {
  const {
    STUDENT_AUTH_PROJECT: projectId,
    STUDENT_FIREBASE_PROJECT: crm,
    STUDENT_FIREBASE_DATABASE: databaseId,
  } = process.env
  if (!projectId || !crm || !databaseId || projectId === crm || projectId === 'astral-thunder-kf6jr')
    throw Error()
  if (
    (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) &&
    !(
      projectId.startsWith('demo-') &&
      crm.startsWith('demo-') &&
      process.env.FIREBASE_AUTH_EMULATOR_HOST &&
      process.env.FIRESTORE_EMULATOR_HOST
    )
  )
    throw Error()
  const records = JSON.parse(await text(stdin))
  if (
    !Array.isArray(records) ||
    !records.length ||
    records.length > 100 ||
    new Set(records.map((r) => r.id)).size !== records.length ||
    new Set(records.map((r) => r.email.trim().toLowerCase())).size !== records.length
  )
    throw Error()
  const target = getAuth(initializeApp({ projectId }))
  const fs = new Firestore({ projectId: crm, databaseId })
  const pending = []
  for (const r of records) {
    if (
      Object.keys(r).sort().join(',') !== 'email,id,verified' ||
      typeof r.verified !== 'boolean' ||
      !/^[0-9a-f-]{36}$/.test(r.id) ||
      !/^[^@\s]+@[^@\s]+$/.test(r.email)
    )
      throw Error()
    const contact = await fs.doc('websiteContacts/profile-' + r.id).get()
    if (
      contact.get('source.account_id') !== r.id ||
      contact.get('source.details.email')?.toLowerCase() !== r.email.toLowerCase()
    )
      throw Error()
    const { users } = await target.getUsers([{ uid: r.id }, { email: r.email }])
    if (!users.length) pending.push(r)
    else if (
      users.some(
        (u) =>
          u.uid !== r.id ||
          u.email?.toLowerCase() !== r.email.toLowerCase() ||
          u.disabled ||
          u.emailVerified !== r.verified,
      )
    )
      throw Error()
  }
  const apply = process.argv.includes('--apply')
  if (apply) {
    if (process.env.CONFIRM_STUDENT_PROJECT !== projectId) throw Error()
    for (const r of pending) await target.createUser({ uid: r.id, email: r.email, emailVerified: r.verified })
  }
  console.log(
    JSON.stringify({
      apply,
      total: records.length,
      existing: records.length - pending.length,
      pendingOrCreated: pending.length,
    }),
  )
  await fs.terminate()
}
provision().catch(() => {
  console.error(
    'Provisioning stopped. Check project, source profile and identity conflicts. Rerun the preview before retrying.',
  )
  process.exitCode = 1
})
