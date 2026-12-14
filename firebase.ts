import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { MenuItem } from './data/menuCatalog.ts';
import type {
  ActiveOrder,
  CustomerOrderRecord,
  FirebaseUserSummary,
  ImageAuditSummary,
} from './types/vc360.ts';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
} catch (err) {
  console.error('Firebase initialization warning:', err);
}

export { auth, db };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export async function testFirestoreConnection(): Promise<{
  connected: boolean;
  offline: boolean;
  message: string;
}> {
  if (!db) {
    return {
      connected: false,
      offline: false,
      message: 'Firebase SDK is not initialized.',
    };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      connected: true,
      offline: false,
      message: 'Firestore server connection verified.',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      return {
        connected: false,
        offline: true,
        message: 'Firestore client appears offline or project config unreachable.',
      };
    }
    // Permission denied on /test/connection still proves the server responded
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('missing or insufficient')) {
      return {
        connected: true,
        offline: false,
        message: 'Firestore database online (default-deny security rules active).',
      };
    }
    return {
      connected: false,
      offline: false,
      message: msg,
    };
  }
}

export function mapFirebaseUser(user: User | null): FirebaseUserSummary | null {
  if (!user) return null;
  const email = user.email || '';
  return {
    uid: user.uid,
    displayName: user.displayName || email.split('@')[0] || 'Guest',
    email,
    emailVerified: Boolean(user.emailVerified),
    photoURL: user.photoURL,
    isAdminEmail: Boolean(user.emailVerified) && email.toLowerCase() === 'vanshcuisine@gmail.com',
  };
}

export function subscribeFirebaseAuth(
  onChange: (user: FirebaseUserSummary | null, rawUser: User | null) => void
): () => void {
  if (!auth) {
    onChange(null, null);
    return () => {};
  }
  return onAuthStateChanged(auth, (rawUser) => {
    onChange(mapFirebaseUser(rawUser), rawUser);
  });
}

export async function signInWithGoogleCustomer(): Promise<FirebaseUserSummary> {
  if (!auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserDocuments(cred.user);
  const summary = mapFirebaseUser(cred.user);
  if (!summary) {
    throw new Error('Could not resolve Google user profile.');
  }
  return summary;
}

export async function signOutFirebaseCustomer(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function ensureUserDocuments(user: User): Promise<void> {
  if (!db || !user.emailVerified) return;
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Guest').slice(0, 80);
  const email = (user.email || 'guest@example.com').slice(0, 160);

  const publicRef = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(publicRef);
    if (!existing.exists()) {
      await setDoc(publicRef, {
        displayName,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  const privateRef = doc(db, 'users', user.uid, 'private', 'contact');
  try {
    await setDoc(
      privateRef,
      {
        email,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/contact`);
  }
}

export async function saveOrderToFirestore(
  user: User,
  order: ActiveOrder
): Promise<boolean> {
  if (!db || !user.emailVerified) return false;
  const orderRef = doc(db, 'orders', order.id);
  try {
    await setDoc(orderRef, {
      orderId: order.id.slice(0, 32),
      ownerUid: user.uid,
      table: order.table.slice(0, 32),
      guest: order.guest.slice(0, 60),
      addr: (order.addr || '').slice(0, 160),
      cakeNote: (order.cakeNote || '').slice(0, 100),
      itemCount: Math.max(1, Math.min(60, order.items.length)),
      sub: Number(order.sub),
      gst: Number(order.gst),
      deliv: Number(order.deliv),
      grand: Number(order.grand),
      status: order.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${order.id}`);
    return false;
  }
}

export function subscribeCustomerOrders(
  user: FirebaseUserSummary | null,
  onOrders: (orders: CustomerOrderRecord[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  if (!db || !user) {
    onOrders([]);
    return () => {};
  }

  const ordersCol = collection(db, 'orders');
  const q = user.isAdminEmail
    ? query(ordersCol, orderBy('createdAt', 'desc'))
    : query(ordersCol, where('ownerUid', '==', user.uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: CustomerOrderRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt?.toMillis?.() ?? Date.now();
        return {
          orderId: String(data.orderId || d.id),
          ownerUid: String(data.ownerUid || ''),
          table: String(data.table || ''),
          guest: String(data.guest || ''),
          addr: data.addr ? String(data.addr) : undefined,
          cakeNote: data.cakeNote ? String(data.cakeNote) : undefined,
          itemCount: Number(data.itemCount || 1),
          sub: Number(data.sub || 0),
          gst: Number(data.gst || 0),
          deliv: Number(data.deliv || 0),
          grand: Number(data.grand || 0),
          status: (data.status || 'new') as CustomerOrderRecord['status'],
          createdAtMs: Number(ts),
        };
      });
      onOrders(rows);
    },
    (err) => {
      const info = handleFirestoreError(err, OperationType.LIST, 'orders');
      if (onError) onError(info);
    }
  );
}

export async function syncCatalogToFirestore(
  user: User,
  products: ReadonlyArray<MenuItem>
): Promise<{ syncedCount: number; error?: string }> {
  if (!db) return { syncedCount: 0, error: 'Firestore not initialized.' };
  if (!user.emailVerified || user.email?.toLowerCase() !== 'vanshcuisine@gmail.com') {
    return {
      syncedCount: 0,
      error: 'Sign in with verified administrator Google account (vanshcuisine@gmail.com) to sync catalog to Firestore.',
    };
  }

  try {
    const chunkSize = 40;
    let syncedCount = 0;
    for (let i = 0; i < products.length; i += chunkSize) {
      const slice = products.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of slice) {
        const ref = doc(db, 'products', String(item.id));
        batch.set(ref, {
          id: Math.round(item.id),
          cat: item.cat.slice(0, 40),
          en: item.en.slice(0, 120),
          hi: item.hi.slice(0, 120),
          price: Number(item.price),
          star: Boolean(item.star),
          desc: item.desc.slice(0, 320),
          img: item.img.slice(0, 260),
          isCelebration: Boolean(item.isCelebration),
          imageStatus: item.imageStatus,
          imageVerified: Boolean(item.imageVerified),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      syncedCount += slice.length;
    }
    return { syncedCount };
  } catch (err) {
    const info = handleFirestoreError(err, OperationType.WRITE, 'products');
    return { syncedCount: 0, error: info.error };
  }
}

export async function recordImageAuditRunInFirestore(
  user: User,
  audit: ImageAuditSummary
): Promise<{ ok: boolean; error?: string }> {
  if (!db) return { ok: false, error: 'Firestore not initialized.' };
  if (!user.emailVerified || user.email?.toLowerCase() !== 'vanshcuisine@gmail.com') {
    return { ok: false, error: 'Verified admin Google account required.' };
  }
  const runId = `audit-${Date.now()}`;
  try {
    await setDoc(doc(db, 'imageAuditRuns', runId), {
      totalProducts: audit.totalProducts,
      verifiedCount: audit.verifiedTotalCount,
      pendingCount: audit.pendingCount,
      duplicateCount: audit.duplicateCount,
      brokenCount: audit.brokenCount,
      createdByUid: user.uid,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    const info = handleFirestoreError(err, OperationType.CREATE, `imageAuditRuns/${runId}`);
    return { ok: false, error: info.error };
  }
}
