# Firestore Security Specification

## 1. Data Invariants
1. **Identity & Role Integrity**: A newly created `/users/{userId}` document must have `uid == request.auth.uid` and `role == 'student'`. Users cannot self-assign `role: 'admin'`.
2. **PII Isolation**: User profiles contain `email` and `name`, and certificates contain `recipientName`. Reads (`get` and `list`) are restricted strictly to the owning user or verified admins.
3. **Enrollment Ownership & Initial State**: Enrollments (`/enrollments/{userId}_{courseId}`) must start with `progress == 0`, `isCompleted == false`, `isPaidForCertificate == false`, `paymentProvider == 'none'`, and `completedModules.size() == 0`.
4. **Payment State Locking**: Users cannot flip `isPaidForCertificate` to `true` until `isCompleted == true`, and once paid, payment fields cannot be reverted or overwritten by non-admins.
5. **Certificate Prerequisite Gate**: A `/certificates/{certId}` document cannot be created unless the user's matching `/enrollments/{userId}_{courseId}` document exists and has `isPaidForCertificate == true`.
6. **Server Timestamp Enforcement**: All `createdAt`, `enrolledAt`, `updatedAt`, and `issuedAt` fields must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Assigned Admin**: `POST /users/{uid}` with `role: "admin"`.
2. **Shadow Field Injection**: `POST /users/{uid}` with extra field `isSuperUser: true`.
3. **Unverified Email Write**: Creating `/enrollments/{id}` with `request.auth.token.email_verified == false`.
4. **Cross-User Enrollment Spoof**: User A creating `/enrollments/{userB_c_phase1}` with `userId: userB`.
5. **Free Paid-Certificate Bypass**: Creating `/enrollments/{id}` with `isPaidForCertificate: true`.
6. **Incomplete Course Certificate Bypass**: Updating `isPaidForCertificate: true` when `existing().isCompleted == false`.
7. **Unverified Certificate Issuance**: Creating `/certificates/{certId}` when enrollment `isPaidForCertificate == false`.
8. **ID Poisoning**: Creating `/enrollments/bad$id!!withSpacesAnd150Chars...` exceeding 128 chars or failing regex.
9. **Array Overflow (Denial of Wallet)**: Updating `completedModules` with 31+ items.
10. **Client Timestamp Forgery**: Creating a payment record with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Blanket User List Scraping**: Non-admin running `list` on `/users` or `/payments`.
12. **Terminal State Tampering**: Attempting to modify an existing `/certificates/{certId}` or `/payments/{paymentId}` as a student.
