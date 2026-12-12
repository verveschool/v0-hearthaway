// This module is only imported from server actions, route handlers and server components.
import { Firestore, FieldValue } from '@google-cloud/firestore'
import { createHash, randomInt, randomUUID } from 'node:crypto'

export const useStudentStore = process.env.STUDENT_STORE === 'firestore'
let db: Firestore | undefined
function store() {
  const projectId = process.env.STUDENT_FIREBASE_PROJECT
  const databaseId = process.env.STUDENT_FIREBASE_DATABASE
  if (!useStudentStore || !projectId || !databaseId) throw Error('Student store unavailable')
  if (process.env.FIRESTORE_EMULATOR_HOST && !projectId.startsWith('demo-'))
    throw Error('Invalid emulator project')
  return (db ??= new Firestore({ projectId, databaseId, preferRest: !process.env.FIRESTORE_EMULATOR_HOST }))
}
type Identity = { id: string; email?: string; email_confirmed_at?: string }
type Room = { room_slug: string; created_at: string }
type Item = Room & { shortlist_id: string }
type List = { id: string; name: string; created_at: string; items: Item[] }
type Preferences = { accountId: string; savedRooms: Room[]; shortlists: List[] }
type Contact = {
  first_name?: string
  last_name?: string
  phone?: string | null
  city?: string | null
  country?: string | null
  university?: string | null
  accommodation_preference?: string | null
}
type RequestDetails = Contact & {
  room_slug?: string | null
  message?: string | null
  contact_email?: string | null
  enquiry_type?: string
}
type History = {
  id: string
  created_at: string
  updated_at: string
  message: string
  status: string
  room_slug: string
  city: string
  university: string
  enquiry_type: string
}
function owner(user: Identity, requireVerified = true) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(user.id) || (requireVerified && !user.email_confirmed_at) || !user.email)
    throw Error('Verified account required')
  return user.id
}
function preferences(id: string, data?: FirebaseFirestore.DocumentData): Preferences {
  if (!data) return { accountId: id, savedRooms: [], shortlists: [] }
  if (data.accountId !== id || !Array.isArray(data.savedRooms) || !Array.isArray(data.shortlists))
    throw Error('Invalid preferences')
  return { accountId: id, savedRooms: data.savedRooms, shortlists: data.shortlists }
}
export async function accountData(user: Identity) {
  const id = owner(user),
    fs = store()
  const [prefs, profile, activity, services, documents, payments, suggestions] = await Promise.all([
    fs.doc('websitePreferences/' + id).get(),
    fs.doc('websiteContacts/profile-' + id).get(),
    fs.collection('websiteActivity').where('source.account_id', '==', id).get(),
    fs.collection('websiteServices').where('accountId', '==', id).get(),
    fs.collection('websiteDocuments').where('accountId', '==', id).get(),
    fs.collection('websitePayments').where('accountId', '==', id).get(),
    fs.collection('websiteSuggestions').where('accountId', '==', id).get(),
  ])
  const p = preferences(id, prefs.data())
  const history = (kind: string): History[] =>
    activity.docs
      .flatMap((doc) => {
        const source = doc.get('source')
        if (source.kind !== kind || source.account_id !== id) return []
        const d = source.details
        return [
          {
            id: source.source_id,
            created_at: d.created_at,
            updated_at: source.updated_at,
            message: d.message,
            status: d.status,
            room_slug: d.room_slug,
            city: d.city,
            university: d.university,
            enquiry_type: d.enquiry_type,
          },
        ]
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return {
    services: services.docs.map((d) => ({
      id: d.id,
      service_slug: d.get('service_slug'),
      message: d.get('message'),
      status: d.get('status'),
      created_at: d.get('created_at'),
    })),
    documents: documents.docs.map((d) => ({
      id: d.id,
      file_name: d.get('file_name'),
      object_path: d.get('object_path'),
      byte_size: d.get('byte_size'),
      created_at: d.get('created_at'),
    })),
    payments: payments.docs.map((d) => ({
      id: d.id,
      amount_minor: d.get('amount_minor'),
      currency: d.get('currency'),
      provider: d.get('provider'),
      status: d.get('status'),
      created_at: d.get('created_at'),
    })),
    suggestions: suggestions.docs.map((d) => ({
      id: d.id,
      room_slug: d.get('room_slug'),
      note: d.get('note'),
      created_at: d.get('created_at'),
    })),
    profile: profile.get('source.details') ?? null,
    saved: p.savedRooms,
    lists: p.shortlists,
    items: p.shortlists.flatMap((l) => l.items),
    enquiries: history('enquiry'),
    bookings: history('booking'),
  }
}
type Change =
  | { op: 'save' | 'remove'; slug: string }
  | { op: 'create'; name: string }
  | { op: 'delete'; list: string }
  | { op: 'add' | 'drop'; list: string; slug: string }
export async function changePreference(user: Identity, change: Change) {
  const id = owner(user),
    fs = store(),
    ref = fs.doc('websitePreferences/' + id)
  await fs.runTransaction(async (tx) => {
    const p = preferences(id, (await tx.get(ref)).data())
    const created_at = new Date().toISOString()
    switch (change.op) {
      case 'save':
        if (!p.savedRooms.some((r) => r.room_slug === change.slug))
          p.savedRooms.unshift({ room_slug: change.slug, created_at })
        break
      case 'remove':
        p.savedRooms = p.savedRooms.filter((r) => r.room_slug !== change.slug)
        break
      case 'create':
        if (p.shortlists.some((l) => l.name.toLowerCase() === change.name.toLowerCase()))
          throw Error('Duplicate list')
        p.shortlists.unshift({ id: randomUUID(), name: change.name, created_at, items: [] })
        break
      case 'delete':
        p.shortlists = p.shortlists.filter((l) => l.id !== change.list)
        break
      default: {
        const list = p.shortlists.find((l) => l.id === change.list)
        if (!list) throw Error('Unknown list')
        list.items = list.items.filter((r) => r.room_slug !== change.slug)
        if (change.op === 'add')
          list.items.unshift({ shortlist_id: list.id, room_slug: change.slug, created_at })
      }
    }
    tx.set(ref, p)
  })
}
export async function saveContact(user: Identity, fields: Contact) {
  const id = owner(user, false),
    fs = store(),
    ref = fs.doc('websiteContacts/profile-' + id)
  await fs.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data()?.source?.details
    const now = new Date().toISOString()
    tx.set(ref, {
      state: 'contact',
      profileVersion: now,
      source: {
        kind: 'profile',
        source_id: id,
        account_id: id,
        updated_at: now,
        details: { ...fields, email: user.email, created_at: current?.created_at || now },
      },
    })
  })
}
export async function attemptWrite(action: Promise<void>) {
  try {
    await action
    return { error: null }
  } catch {
    return { error: { code: 'unavailable' } }
  }
}
const mail = (s: unknown) =>
  String(s || '')
    .trim()
    .toLowerCase()
const phone = (s: unknown) => String(s || '').replace(/\D/g, '')
export async function intake(kind: 'booking' | 'enquiry', user: Identity | null, input: RequestDetails) {
  const fs = store(),
    account = user ? owner(user) : null
  if (!account && kind === 'booking') throw Error('Sign in required')
  const now = new Date(),
    created_at = now.toISOString()
  const sourceId = createHash('sha256')
    .update(JSON.stringify([kind, account, input, Math.floor(now.getTime() / 300000)]))
    .digest('hex')
  const key = kind + '-' + sourceId
  const ref = fs.doc('websiteActivity/' + key),
    lock = fs.doc('leadOperations/intake')
  await fs.runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) return
    await tx.get(lock)
    const contact = account ? await tx.get(fs.doc('websiteContacts/profile-' + account)) : null
    const profile = contact?.data()?.source?.details
    const email = mail(account ? user?.email : input.contact_email),
      number = phone(input.phone || profile?.phone)
    const details = {
      ...input,
      email,
      phone: input.phone || profile?.phone || '',
      created_at,
      status: kind === 'booking' ? 'requested' : 'new',
    }
    const source = { kind, source_id: sourceId, account_id: account, updated_at: created_at, details }
    const review = (reviewReason: string) =>
      tx.create(ref, { source, state: 'review', reviewReason, leadId: null })
    if (!email && !number) {
      review('Missing contact')
      return
    }
    if (account && input.contact_email && mail(input.contact_email) !== email) {
      review('Different submitted email')
      return
    }
    if (input.enquiry_type === 'service') {
      review('Student service request')
      return
    }
    if (!account) {
      const profiles = await tx.get(
        fs.collection('websiteContacts').select('source.details.email', 'source.details.phone'),
      )
      if (
        profiles.docs.some(
          (p) =>
            (email && mail(p.get('source.details.email')) === email) ||
            (number && phone(p.get('source.details.phone')) === number),
        )
      ) {
        review('Guest contact overlaps a website profile')
        return
      }
    }
    const leads = await tx.get(
      fs
        .collection('students')
        .select(
          'studentId',
          'phone',
          'email',
          'whatsApp',
          'websiteAccountId',
          'archivalStatus',
          'isTestRecord',
        ),
    )
    const hits = leads.docs.filter(
      (l) =>
        (account && l.get('websiteAccountId') === account) ||
        (email && mail(l.get('email')) === email) ||
        (number && [phone(l.get('phone')), phone(l.get('whatsApp'))].includes(number)),
    )
    const existing = hits.at(0)
    if (existing) {
      const linked = existing.get('websiteAccountId')
      const exact =
        email && number && mail(existing.get('email')) === email && phone(existing.get('phone')) === number
      if (
        hits.length !== 1 ||
        existing.get('isTestRecord') ||
        existing.get('archivalStatus') !== 'Active' ||
        (linked ? linked !== account : !exact)
      ) {
        review('Check contact or account match')
        return
      }
    }
    const lead = existing?.ref ?? fs.doc('students/web-' + sourceId)
    let studentId = existing?.get('studentId')
    if (!existing) {
      const ids = new Set(leads.docs.map((l) => l.get('studentId')))
      do {
        studentId = 'HA-' + now.getUTCFullYear() + '-' + randomInt(100000, 1000000)
      } while (ids.has(studentId))
      const firstName = input.first_name || profile?.first_name || '',
        lastName = input.last_name || profile?.last_name || ''
      tx.create(lead, {
        id: lead.id,
        studentId,
        firstName,
        lastName,
        fullName: [firstName, lastName].filter(Boolean).join(' ') || email || number,
        email,
        phone: details.phone,
        whatsApp: details.phone,
        leadSource: 'Website',
        partnerId: 'direct',
        partnerName: 'Direct',
        destinationCountry: input.country || profile?.country || '',
        destinationCity: input.city || profile?.city || '',
        university: input.university || profile?.university || '',
        accommodationPreference: input.accommodation_preference || '',
        course: '',
        intake: '',
        nationality: '',
        currentCountry: '',
        moveInDate: '',
        moveOutDate: '',
        budget: 0,
        currency: 'GBP',
        preferredRoom: '',
        occupants: 1,
        passportStatus: 'Pending Verification',
        accommodationStatus: 'Requirement Pending',
        bookingStatus: 'Not Started',
        moveInStatus: 'Upcoming',
        commissionStatus: 'Pending',
        salesOwnerId: '',
        leadOwnerId: '',
        assignedSalesExecutiveId: '',
        leadOwnerName: 'Unassigned',
        salesOwnerName: 'Unassigned',
        assignedSalesExecutiveName: 'Unassigned',
        pipelineStage: 'New',
        priority: 'Medium',
        leadStatus: 'New',
        archivalStatus: 'Active',
        isTestRecord: false,
        createdAt: created_at,
        updatedAt: created_at,
        notes: input.message || '',
        ...(account ? { websiteAccountId: account } : {}),
      })
    } else if (account && !existing.get('websiteAccountId')) {
      // Never grant access to CRM data based on a website contact match.
      tx.update(lead, { websiteAccountId: account })
    }
    const id = 'website-' + key
    tx.create(fs.doc('activities/' + id), {
      id,
      activityId: id,
      studentId,
      leadDocumentId: lead.id,
      timestamp: created_at,
      performedBy: { userId: 'website-sync', name: 'HearthAway website', role: 'system' },
      activityType: 'Website ' + kind,
      description: [input.enquiry_type, input.room_slug, input.message].filter(Boolean).join('\n'),
    })
    tx.create(ref, { source, state: existing ? 'linked' : 'new', leadId: lead.id })
    tx.set(lock, { updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  })
}

export async function requestService(user: Identity, service_slug: string, message: string) {
  const id = owner(user),
    now = new Date().toISOString()
  await store()
    .collection('websiteServices')
    .add({ accountId: id, service_slug, message, status: 'requested', created_at: now, updated_at: now })
}
export async function recordDocument(
  user: Identity,
  file: { file_name: string; byte_size: number; object_path: string; content_type: string },
) {
  const id = owner(user)
  if (!file.object_path.startsWith(id + '/') || file.object_path.includes('..' + '/'))
    throw Error('Wrong owner')
  await store()
    .collection('websiteDocuments')
    .add({ accountId: id, ...file, created_at: new Date().toISOString() })
}
