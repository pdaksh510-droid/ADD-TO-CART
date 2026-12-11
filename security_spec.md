# SHOPNOVA Firestore Security Specification

## 1. Data Invariants

1. **Identity & Privilege Isolation**: No user may create or mutate a user profile with `role: 'admin'`. Admin privileges derive exclusively from the verified bootstrap email (`email_verified == true`) or the read-only `/admins/{uid}` registry.
2. **PII Containment**: `/users/{userId}`, `/users/{userId}/addresses/*`, and `/orders/*` contain PII (`email`, `phone`, `shippingAddress`) and are strictly readable only by the owning UID or an Admin.
3. **Master Gate Relational Integrity**: Subcollections under `/users/{userId}` (`addresses`, `cart`, `wishlist`) verify that the parent `/users/{userId}` document exists and that `request.auth.uid == userId`. Orders require that the creating user's `/users/{uid}` document exists.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on every write. Ownership fields (`uid`, `userId`) are immutable.
5. **Terminal Order Locking & Tiered Updates**: Customers may only transition `placed`/`confirmed` orders to `cancelled` or `delivered` orders to `return_requested`. Terminal states (`cancelled`, `refunded`) are locked against non-admin mutation. Only admins may advance fulfillment statuses (`confirmed`, `packed`, `shipped`, `out_for_delivery`, `delivered`, `refunded`).
6. **Path Hardening & Volumetric Bounds**: All single-document path IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128. Every string and list field enforces explicit size caps.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Assigned Admin Escalation**: `CREATE /users/{uid}` with `{ role: "admin", ... }`.
2. **Role Mutation via Profile Update**: `UPDATE /users/{uid}` changing `role` from `"customer"` to `"admin"`.
3. **Cross-User PII Read**: `GET /users/{otherUid}` by a non-admin customer.
4. **Unscoped Order Scraping**: `LIST /orders` without matching `userId == request.auth.uid` as a non-admin.
5. **Email Spoofing Admin Bypass**: Request claiming admin email with `email_verified: false`.
6. **Shadow Field Injection**: `UPDATE /users/{uid}` adding ghost field `isVerifiedAdmin: true`.
7. **ID Poisoning Attack**: `CREATE /orders/{200-char-junk-id}` or ID containing spaces/slashes.
8. **Order Identity Spoofing**: `CREATE /orders/{id}` with `userId: "victim_uid"` != `request.auth.uid`.
9. **Order State Shortcutting**: Customer `UPDATE /orders/{id}` directly setting `status: "delivered"` or `paymentStatus: "paid"`.
10. **Terminal State Resurrection**: Customer `UPDATE /orders/{id}` changing `status` from `"cancelled"` back to `"placed"`.
11. **Timestamp Forgery**: `CREATE /reviews/{id}` with backdated `createdAt` != `request.time`.
12. **Catalog Tampering by Non-Admin**: Customer `UPDATE /products/{id}` setting `price: 0.01`.
