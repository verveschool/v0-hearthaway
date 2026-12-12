import { cookies } from 'next/headers'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { createClient } from '@/lib/supabase/server'
import { saveContact, useStudentStore } from '@/lib/student-store'

export const firebaseLogin = process.env.STUDENT_AUTH === 'firebase'
const sessionName = '__Host-hearthaway-student'
const lifetime = 5 * 24 * 60 * 60 * 1000

function auth() {
  const projectId = process.env.STUDENT_AUTH_PROJECT
  if (
    !firebaseLogin ||
    !useStudentStore ||
    !projectId ||
    projectId === process.env.STUDENT_FIREBASE_PROJECT ||
    projectId === 'astral-thunder-kf6jr' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST
  ) {
    throw Error('A separate student identity project is required')
  }
  const existing = getApps().find((app) => app.name === 'website-students')
  return getAuth(existing ?? initializeApp({ projectId }, 'website-students'))
}
async function request(action: string, fields: Record<string, string | boolean>) {
  auth()
  const key = process.env.STUDENT_AUTH_WEB_KEY
  if (!key) throw Error('Student authentication unavailable')
  const response = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:' + action + '?key=' + encodeURIComponent(key),
    {
      method: 'POST',
      body: JSON.stringify(fields),
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    },
  )
  if (!response.ok) throw Error('Unable to complete account request')
  return response.json()
}
export async function studentUser() {
  if (!firebaseLogin) return (await (await createClient()).auth.getUser()).data.user
  const cookie = (await cookies()).get(sessionName)?.value
  if (!cookie) return null
  try {
    const verified = await auth().verifySessionCookie(cookie, true)
    if (!verified.email_verified || !verified.email) return null
    return {
      id: verified.uid,
      email: verified.email,
      email_confirmed_at: new Date(verified.auth_time * 1000).toISOString(),
      user_metadata: { first_name: '', last_name: '', phone: '' },
    }
  } catch {
    return null
  }
}
export async function loginStudent(email: string, password: string) {
  const { idToken } = await request('signInWithPassword', { email, password, returnSecureToken: true })
  const token = await auth().verifyIdToken(idToken, true)
  if (!token.email_verified) {
    await request('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken })
    return false
  }
  const session = await auth().createSessionCookie(idToken, { expiresIn: lifetime })
  ;(await cookies()).set(sessionName, session, {
    secure: true,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: lifetime / 1000,
  })
  return true
}
export async function registerStudent(
  email: string,
  password: string,
  first_name: string,
  last_name: string,
  phone: string,
) {
  const { idToken } = await request('signUp', { email, password, returnSecureToken: true })
  const token = await auth().verifyIdToken(idToken)
  if (!token.email) throw Error('No email')
  await saveContact({ id: token.uid, email: token.email }, { first_name, last_name, phone })
  await request('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken })
}
export async function resetStudent(email: string) {
  await request('sendOobCode', { requestType: 'PASSWORD_RESET', email })
}
export async function logoutStudent() {
  ;(await cookies()).delete(sessionName)
}
