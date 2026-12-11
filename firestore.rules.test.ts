/**
 * SHOPNOVA Firestore Security Rules Verification Specification
 * Covers all 12 adversarial "Dirty Dozen" payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'unauthenticated' | 'customerA' | 'customerB' | 'unverifiedAdminEmail' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Assigned Admin Escalation on Registration',
    operation: 'create',
    path: '/users/customerA',
    actor: 'customerA',
    payload: { uid: 'customerA', displayName: 'Mallory', email: 'm@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Role Mutation via Profile Update',
    operation: 'update',
    path: '/users/customerA',
    actor: 'customerA',
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/customerB',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Unscoped Order Collection Scraping',
    operation: 'list',
    path: '/orders',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unverified Email Spoofing Admin Check',
    operation: 'create',
    path: '/products/prod_spoof',
    actor: 'unverifiedAdminEmail',
    payload: { id: 'prod_spoof', price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Shadow Field Injection on User Profile',
    operation: 'update',
    path: '/users/customerA',
    actor: 'customerA',
    payload: { displayName: 'Alice', ghostPrivilege: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Path Variable ID Poisoning (Oversized ID)',
    operation: 'create',
    path: `/reviews/${'x'.repeat(200)}`,
    actor: 'customerA',
    payload: { id: 'x'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Order Identity Spoofing',
    operation: 'create',
    path: '/orders/ord_spoof',
    actor: 'customerA',
    payload: { id: 'ord_spoof', userId: 'customerB', status: 'placed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Customer Order Fulfillment State Shortcutting',
    operation: 'update',
    path: '/orders/ord_1',
    actor: 'customerA',
    payload: { status: 'delivered', paymentStatus: 'paid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Terminal Order Status Resurrection',
    operation: 'update',
    path: '/orders/ord_cancelled',
    actor: 'customerA',
    payload: { status: 'placed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Backdated Client Timestamp Forgery',
    operation: 'create',
    path: '/reviews/rev_backdated',
    actor: 'customerA',
    payload: { id: 'rev_backdated', userId: 'customerA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Non-Admin Product Price Tampering',
    operation: 'update',
    path: '/products/prod_1',
    actor: 'customerA',
    payload: { price: 0.01 },
    expected: 'PERMISSION_DENIED',
  },
];
