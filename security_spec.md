# Security Specification — Vinhomes Mỹ Lâm 3-Role RBAC (Admin / Customer / Partner)

## 1. Data Invariants
1. **Strict 3-Role Isolation**: Roles (`admin`, `customer`, `partner`) are derived solely from trusted Firestore documents (`/admins/{uid}`, `/users/{uid}`) and verified bootstrap admin email (`email_verified == true`), never from client-supplied claims.
2. **Zero Self-Privilege Escalation**: Self-registration on `/users/{uid}` MUST lock `role == 'customer'`, `status == 'active'`, and `partnerCode == ''`. Users may only update `displayName`, `phone`, `requestedRole`, `agencyName`, and `updatedAt` on their own profile; only Admins can grant `partner` or `admin`.
3. **Strict Owner Isolation & PII Protection**:
   - `/users/{uid}`: readable only by owner (`request.auth.uid == userId`) or Admin.
   - `/customerFavorites/{favId}`: readable/creatable/deletable only by owner (`userId == request.auth.uid`) or Admin.
   - `/appointments/{appointmentId}`: verified customers may create visits locked to `customerUid == request.auth.uid` and `status == 'Hẹn xem dự án'`, and may only read/list their own appointments (`customerUid == request.auth.uid`); Admins oversee all appointments.
   - `/partnerReferrals/{referralId}`: active Partners may only read/list/create referrals where `partnerUid == request.auth.uid` and initial `status == 'Mới gửi'`; Admins update status/commission.
   - `/listings/{listingId}`: public reads only `'Đã duyệt'`; active Partners may create/edit/delete only their own (`authorUid == request.auth.uid`) with approval forced back to `'Chờ duyệt'`; Admins moderate all listings.
   - `/leads/{leadId}` and `/leads/{leadId}/notes/{noteId}`: PII strictly readable/editable by Admins only; public lead creation locked to `status == 'Khách mới'` and non-partner public sources; `'Đối tác'` source locked to active Partners/Admins.
4. **Denial-of-Wallet Evaluation Order**: Rules evaluate authentication (`isVerified()`), ownership (`request.auth.uid == ...`), and static validation (`isValidId`, `isValid[Entity]`) BEFORE calling `exists()` or `get()` (`isAdmin()`, `isPartner()`).
5. **Temporal, Immutability & Path Integrity**: Document IDs match `^[a-zA-Z0-9_\-]+$` (1–128 chars), every string has explicit `.size()` bounds, server timestamps must equal `request.time` on write, `createdAt`/owner UIDs are immutable after creation, and `siteConfig` public `get` is restricted to `main`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promote to Admin on Create**: Authenticated user creates `/users/{myUid}` with `{ role: "admin", ... }` -> DENIED (`role` must equal `'customer'`).
2. **Self-Promote Role on Update**: Customer updates `/users/{myUid}` changing `role` from `'customer'` to `'partner'` -> DENIED (`role` immutable and excluded from `affectedKeys().hasOnly(...)`).
3. **Shadow Field Injection**: Customer updates `/users/{myUid}` adding `{ isVerifiedPartner: true }` -> DENIED (`hasOnly` check).
4. **Cross-User PII Read**: Customer A reads `/users/{customerBUid}` -> DENIED (`uid != userId`).
5. **Cross-Customer Appointment Scraping**: Customer A queries `/appointments` without `where('customerUid', '==', uid)` or reads Customer B's appointment -> DENIED (`resource.data.customerUid == request.auth.uid`).
6. **Customer Appointment Ownership Spoofing**: Customer A creates `/appointments/apt-1` with `{ customerUid: "customerB", status: "Hẹn xem dự án" }` -> DENIED (`customerUid == request.auth.uid`).
7. **Partner Referral Scraping (Cross-Partner List)**: Partner A queries `/partnerReferrals` targeting Partner B -> DENIED (`resource.data.partnerUid == request.auth.uid`).
8. **Partner Bypassing Referral Status / Spoofing UID**: Partner creates `/partnerReferrals/ref-2` with `status: "Đã chốt"` or another `partnerUid` -> DENIED.
9. **Partner Self-Approving Listing**: Partner creates or updates `/listings/lst-1` with `approvalStatus: "Đã duyệt"` -> DENIED (must be `'Chờ duyệt'` with empty `reviewNote` and `reviewedBy`).
10. **Public Spoofing Partner Lead Source**: Anonymous user creates `/leads/lead-1` with `source: "Đối tác"` -> DENIED (`isPartner()` required for `'Đối tác'`).
11. **Unverified Admin Email Spoof**: User with `email: "son0942475909@gmail.com"` and `email_verified: false` reads `/leads` -> DENIED (`isVerified()` fails).
12. **Resource Poisoning / Invalid Doc ID / Value Poisoning**: Attacker writes `/users/../../evil$id`, oversized 2KB string, or wrong-typed field on whitelisted update key -> DENIED (`isValidId` and `isValid[Entity]`).
