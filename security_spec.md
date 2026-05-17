# Security Specification - Hishab Nikash

## Data Invariants
- A transaction must have a valid type (dena/paona).
- A transaction must have a non-empty personName.
- A transaction must have a positive amount.
- App settings must only be modifiable by an authenticated session.

## The "Dirty Dozen" Payloads (Unauthorized Attempts)
1. Creating a transaction with no personName.
2. Creating a transaction with a negative amount.
3. Updating a transaction to change its `id`.
4. Deleting a transaction without an active session.
5. Updating `settings/global` with a 1MB string for `businessName`.
6. Creating a transaction with an invalid `type` (e.g., 'gift').
7. Injecting a "Ghost Field" `isDeleted: true` during update.
8. Modifying `settings/global` to set `userName` to a non-string value.
9. Deleting the `settings/global` document.
10. Listing transactions without being signed in.
11. Reading `settings/global` without being signed in.
12. Attempting to bypass the `isValidId` check by using special characters like `$` or `.` in doc IDs.

## Test Runner (Mock Tests Summary)
- `PERMISSION_DENIED` for all unauthenticated reads/writes.
- `PERMISSION_DENIED` for malformed transaction data.
- `ALLOW` for authenticated users to perform CRUD on their own context.

Note: Since this app uses anonymous auth for a single management instance, the rules will allow CRUD for all authenticated UIDs for now.
