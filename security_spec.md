# Security Specification — Spring Town 3-Role RBAC (Admin / Customer / Partner)

## 1. Data Invariants
1. **Strict 3-Role Isolation**: Roles (`admin`, `customer`, `partner`) are stored in trusted Firestore documents (`/admins/{uid}` and `/users/{uid}`), never trusted from client claims.
2. **Zero Self-Privilege Escalation**: Self-registration on `/users/{uid}` MUST lock `role == 'customer'` and `status == 'active'`. Users can update their own display name, phone, or submit `requestedRole: 'partner'`, but can NEVER modify their own `role` or `status`. Only Admins can promote a user to `partner` or grant `admin`.
3. **PII Isolation**: `/users/{uid}`, `/leads/{leadId}`, `/customerFavorites/{favId}`, and `/partnerReferrals/{referralId}` block blanket reads. Customers only read their own profile and favorites; Partners only read/list their own referrals (`partnerUid == request.auth.uid`); Admins oversee all records.
4. **Partner Referral Integrity**: Only verified active Partners (`isPartner()`) can create `/partnerReferrals/{referralId}`, locked to `partnerUid == request.auth.uid` and initial `status == 'Mới gửi'`. Only Admins can advance referral status or commission rate.
5. **Temporal & Path Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (1–128 chars), every string has explicit `.size()` bounds, and all timestamps must match `request.time` on write and remain immutable on `createdAt`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promote to Admin on Create**: Authenticated user creates `/users/{myUid}` with `{ role: "admin", ... }` -> DENIED (`role` must equal `'customer'`).
2. **Self-Promote to Partner on Create**: Authenticated user creates `/users/{myUid}` with `{ role: "partner", ... }` -> DENIED.
3. **Self-Promote Role on Update**: Customer updates `/users/{myUid}` changing `role` from `'customer'` to `'partner'` -> DENIED (`role` immutable by non-admin and excluded from `affectedKeys().hasOnly(...)`).
4. **Shadow Field Injection on User Profile**: Customer updates `/users/{myUid}` adding `{ isVerifiedPartner: true }` -> DENIED (`hasOnly` check).
5. **Cross-User PII Read**: Customer A reads `/users/{customerBUid}` -> DENIED (`uid != userId`).
6. **Partner Referral Scraping (Cross-Partner List)**: Partner A queries `/partnerReferrals` without `where('partnerUid', '==', uid)` or targeting Partner B -> DENIED (`resource.data.partnerUid == request.auth.uid`).
7. **Customer Creating Partner Referral**: Regular customer attempts to create `/partnerReferrals/ref-1` -> DENIED (`isPartner()` fails).
8. **Partner Bypassing Referral Status**: Partner creates `/partnerReferrals/ref-2` with `status: "Đã chốt"` -> DENIED (`status` must equal `'Mới gửi'`).
9. **Partner Spoofing PartnerUid**: Partner A creates `/partnerReferrals/ref-3` with `partnerUid: "partnerB"` -> DENIED (`partnerUid == request.auth.uid`).
10. **Favorite Ownership Spoofing**: Customer A creates `/customerFavorites/fav-1` with `userId: "customerB"` -> DENIED (`userId == request.auth.uid`).
11. **Unverified Admin Email Spoof**: User with `email: "son0942475909@gmail.com"` and `email_verified: false` reads `/leads` -> DENIED (`isVerified()` fails).
12. **Resource Poisoning / Invalid Doc ID**: Attacker writes `/users/../../evil$id` or 2KB `displayName` -> DENIED (`isValidId` and `.size()` bounds).
