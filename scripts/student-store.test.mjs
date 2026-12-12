import assert from 'node:assert/strict'
import { Firestore } from '@google-cloud/firestore'
if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:48081')
  throw Error('Local Firestore emulator required')
const projectId = 'demo-hearthaway-qa'
Object.assign(process.env, {
  STUDENT_STORE: 'firestore',
  STUDENT_FIREBASE_PROJECT: projectId,
  STUDENT_FIREBASE_DATABASE: '(default)',
})
const { saveContact, accountData, intake, changePreference } = await import('../lib/student-store.ts')
const db = new Firestore({ projectId })
const user = { id: 'fixture', email: 'student@example.invalid', email_confirmed_at: '2026-12-01' }
const other = { ...user, id: 'other', email: 'other@example.invalid' }
const contact = { first_name: 'Test', phone: '+44 5555555555' }
await assert.rejects(accountData({ ...user, email_confirmed_at: undefined }))
await saveContact(user, contact)
await changePreference(user, { op: 'create', name: 'My list' })
const list = (await accountData(user)).lists[0].id
await assert.rejects(changePreference(other, { op: 'add', slug: 'sample', list }))
await changePreference(user, { op: 'add', slug: 'sample', list })
await changePreference(user, { op: 'save', slug: 'sample' })
assert.equal((await accountData(user)).items.length, 1)
assert.equal((await accountData(other)).saved.length, 0)
await intake('enquiry', null, { ...contact, contact_email: user.email })
const leads = db.collection('students')
assert.equal((await leads.get()).size, 0)
await Promise.all([0, 1].map(() => intake('enquiry', user, contact)))
assert.equal((await leads.get()).size, 1)
const ref = (await leads.get()).docs[0].ref
await ref.update({ leadOwnerId: 'preserve' })
await intake('booking', user, { room_slug: 'sample' })
assert.equal((await leads.get()).size, 1)
assert.equal((await ref.get()).get('leadOwnerId'), 'preserve')
assert.equal((await accountData(user)).bookings.length, 1)
assert.equal((await accountData(other)).bookings.length, 0)
await intake('enquiry', other, contact)
assert.equal((await db.collection('websiteActivity').where('state', '==', 'review').get()).size, 2)
console.log('PASS verified owner, list isolation, repeat, overlap, preservation, booking and review')
await db.terminate()
if (process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:49199') {
  const {spawnSync} = await import('node:child_process')
  const id='11111111-1111-4111-9111-111111111111'
  const email='student-migrate@example.invalid'
  await saveContact({id,email},{first_name:'Sample'})
  const run = (apply, dest='demo-auth-student') => spawnSync(process.execPath,
    ['scripts/provision-students.mjs', ...(apply?['--apply']:[])], {
      input:JSON.stringify([{id,email,verified:false}]),encoding:'utf8',timeout:20000,
      env:{...process.env,STUDENT_AUTH_PROJECT:dest,CONFIRM_STUDENT_PROJECT:dest}
    })
  assert.notEqual(run(true, projectId).status,0)
  const check=run(false)
  assert.equal(check.status,0,check.stderr)
  assert.equal(JSON.parse(check.stdout).pendingOrCreated,1)
  const applied=run(true)
  assert.equal(applied.status,0,applied.stderr)
  assert.equal(JSON.parse(run(false).stdout).existing,1)
  console.log('PASS separate identity, preview, provision and repeat')
}
