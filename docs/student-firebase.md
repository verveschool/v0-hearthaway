# Shinrabansho student cutover

Status: draft. Both switches default off. The existing production website remains authoritative until the switch. The catalogue stays on Supabase. Keep website-student-sync disabled. No scheduled replication.

## Data and identity

The website server reads the named CRM Firestore database. Never expose its credentials or direct student access to CRM records. Keep Firebase Authentication for students in a separate identity project so a student email cannot become a CRM staff or partner login. A verified student session may access only the student's website records under the original UID. An attached lead never confers access to a CRM record. Document binaries stay private in the existing bucket, with metadata in Firestore. The service catalogue stays on Supabase. The legacy /team workflow does not manage Firestore records. Use Shinrabansho for new requests.

## Staging

1. Provide application default credentials through a server-only deployment identity. Restrict the identity to the necessary database and user operations. Set STUDENT_FIREBASE_PROJECT, STUDENT_FIREBASE_DATABASE and STUDENT_STORE=firestore in a private preview first. Never point an untrusted preview at production. Enable the Shinrabansho review rules and UI in staging. Keep the CRM intake lock shared with the website.
2. Verify account edits, saved rooms, shortlist isolation, booking history, direct and guest enquiries, housing chat, service requests, document upload and private URL expiry. Check that the housing chat legacy webhook and duplicate enquiry write do not fire. The intake transaction scans projected contact fields. Measure read usage at realistic traffic before rollout. Check the old advisor and team workflows before retirement.
3. For student login use STUDENT_AUTH_PROJECT and STUDENT_AUTH_WEB_KEY for a separate student-only Firebase Authentication project with email/password and hosted verification/reset handlers. Test sign-in, verification, reset, revocation and sign-out using synthetic identities. Never share a cookie or auth project with CRM staff.
4. Run scripts/provision-students.mjs with a private JSON array on stdin consisting only of id, email and verified (boolean) from the current student identity source. No passwords or password hashes. Resolve collisions. For a reviewed import set CONFIRM_STUDENT_PROJECT to the target student identity project and pass --apply. Re-run without --apply to confirm zero pending. No mail is sent by the script. Existing students will need a password reset before their first Firebase sign-in. Confirm the user communication plan before switching STUDENT_AUTH=firebase.
5. Before production, briefly freeze writes and reconcile new or changed profiles, lists, enquiries and bookings since the snapshot, including deletions. Recheck guest ownership separately. Confirm no payments, recommendations, staff assignments, services or documents have appeared without migration. Check the private bucket and catalogue credentials. Run a controlled test on production, then reopen writes. Keep Supabase data until reconciliation and rollback are verified. After new writes, reconcile the delta before rolling back either switch.

## Checks

Use Node 24, pnpm lint, pnpm exec tsc --noEmit --incremental false and pnpm build with catalogue settings. From the sibling CRM checkout with its emulator dependencies installed, run the following, adjusting the relative website directory as needed.

    node_modules/.bin/firebase emulators:exec --only firestore,auth --project demo-hearthaway-qa --config firebase.emulators.json "cd ../website && METADATA_SERVER_DETECTION=none node scripts/student-store.test.mjs"
