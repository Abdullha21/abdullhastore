import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_CHATS,
  SEED_DISCOUNTS,
  SEED_ORDERS,
  SEED_PAYMENT_METHODS,
  SEED_PRODUCTS,
  SEED_SUPPLIERS,
} from '../data/seedData';
import type {
  Banner,
  Category,
  ChatMessage,
  DiscountCoupon,
  DueCustomer,
  Order,
  PaymentMethod,
  Product,
  StoreSettings,
  StoreSnapshot,
  Supplier,
  SupportChat,
} from '../types';
import { db, formatFirestoreError, OperationType } from './firebase';

const STORAGE_KEYS = {
  banners: 'abdullah_banners_v1',
  categories: 'abdullah_categories_v1',
  products: 'abdullah_products_v1',
  discounts: 'abdullah_discounts_v1',
  paymentMethods: 'abdullah_payment_methods_v1',
  suppliers: 'abdullah_suppliers_v1',
  dues: 'abdullah_dues_v1',
  orders: 'abdullah_orders_v1',
  settings: 'abdullah_settings_v1',
  chats: 'abdullah_chats_v1',
  chatMessages: 'abdullah_chat_messages_v1',
} as const;

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadInitialSnapshot(): StoreSnapshot {
  const localSettings = readLocal<Partial<StoreSettings>>(STORAGE_KEYS.settings, {});
  return {
    banners: readLocal<Banner[]>(STORAGE_KEYS.banners, SEED_BANNERS),
    categories: readLocal<Category[]>(STORAGE_KEYS.categories, SEED_CATEGORIES),
    products: readLocal<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS),
    discounts: readLocal<DiscountCoupon[]>(STORAGE_KEYS.discounts, SEED_DISCOUNTS),
    paymentMethods: readLocal<PaymentMethod[]>(STORAGE_KEYS.paymentMethods, SEED_PAYMENT_METHODS),
    suppliers: readLocal<Supplier[]>(STORAGE_KEYS.suppliers, SEED_SUPPLIERS),
    dues: readLocal<DueCustomer[]>(STORAGE_KEYS.dues, []),
    orders: readLocal<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS),
    settings: {
      ...DEFAULT_SETTINGS,
      ...localSettings,
      socialLinks:
        Array.isArray(localSettings.socialLinks) && localSettings.socialLinks.length > 0
          ? localSettings.socialLinks
          : DEFAULT_SETTINGS.socialLinks,
    },
  };
}

export function saveSnapshotLocal(snapshot: Partial<StoreSnapshot>): void {
  if (snapshot.banners) writeLocal(STORAGE_KEYS.banners, snapshot.banners);
  if (snapshot.categories) writeLocal(STORAGE_KEYS.categories, snapshot.categories);
  if (snapshot.products) writeLocal(STORAGE_KEYS.products, snapshot.products);
  if (snapshot.discounts) writeLocal(STORAGE_KEYS.discounts, snapshot.discounts);
  if (snapshot.paymentMethods) writeLocal(STORAGE_KEYS.paymentMethods, snapshot.paymentMethods);
  if (snapshot.suppliers) writeLocal(STORAGE_KEYS.suppliers, snapshot.suppliers);
  if (snapshot.dues) writeLocal(STORAGE_KEYS.dues, snapshot.dues);
  if (snapshot.orders) writeLocal(STORAGE_KEYS.orders, snapshot.orders);
  if (snapshot.settings) writeLocal(STORAGE_KEYS.settings, snapshot.settings);
}

/**
 * Strips undefined keys because Firestore rejects undefined field values.
 */
function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

function guessIconKey(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('rice') || n.includes('chal') || n.includes('dal') || n.includes('atta') || n.includes('maida')) return 'grain';
  if (n.includes('oil') || n.includes('ghee') || n.includes('তেল')) return 'oil';
  if (n.includes('veg') || n.includes('onion') || n.includes('potato') || n.includes('সবজি')) return 'produce';
  if (n.includes('milk') || n.includes('egg') || n.includes('ice') || n.includes('দুধ') || n.includes('ডিম')) return 'dairy';
  if (n.includes('spice') || n.includes('salt') || n.includes('sugar') || n.includes('মসলা')) return 'spice';
  if (n.includes('tea') || n.includes('biscuit') || n.includes('toast') || n.includes('চা') || n.includes('chips') || n.includes('noodle') || n.includes('candy')) return 'tea';
  if (n.includes('drink') || n.includes('water') || n.includes('juice') || n.includes('পানীয়')) return 'drink';
  if (n.includes('clean') || n.includes('soap') || n.includes('tooth') || n.includes('beauty') || n.includes('medicine')) return 'clean';
  return 'basket';
}

function normalizeCategory(id: string, raw: Record<string, unknown>, idx: number): Category {
  const name = String(raw.name ?? raw.title ?? id).trim();
  const imageUrl = String(raw.imageUrl ?? raw.image ?? raw.img ?? '').trim();
  const iconKey = String(raw.iconKey ?? guessIconKey(name));
  const order = typeof raw.order === 'number' ? raw.order : idx + 1;
  return { id, name, imageUrl, iconKey, order };
}

function normalizeProduct(
  id: string,
  raw: Record<string, unknown>,
  categoryByName: Map<string, string>,
): Product {
  const name = String(raw.name ?? raw.title ?? '').trim();
  const imageUrl = String(raw.imageUrl ?? raw.image ?? raw.img ?? raw.photo ?? '').trim();
  const rawCat = String(raw.categoryId ?? raw.category ?? '').trim();
  const resolvedCatId =
    categoryByName.get(rawCat.toLowerCase()) ??
    (rawCat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general');
  const price = Number(raw.price ?? 0) || 0;
  const rawDiscount = Number(raw.discountPrice ?? raw.salePrice ?? 0);
  const discountPrice = rawDiscount > 0 && rawDiscount < price ? rawDiscount : undefined;

  let stock = 20;
  if (typeof raw.stock === 'number' && Number.isFinite(raw.stock)) {
    stock = Math.max(0, raw.stock);
  } else if (typeof raw.stock === 'string') {
    const s = raw.stock.trim().toLowerCase();
    if (s.includes('out') || s === '0' || s.includes('unavailable') || s.includes('শেষ')) {
      stock = 0;
    } else if (/^\d+$/.test(s)) {
      stock = parseInt(s, 10);
    } else {
      stock = 50; // "Available"
    }
  }

  return {
    id,
    name,
    categoryId: resolvedCatId,
    price,
    discountPrice,
    unit: String(raw.unit ?? '১ পিস').trim(),
    stock,
    imageUrl,
    description: String(raw.description ?? '').trim(),
    expiryDate: typeof raw.expiryDate === 'string' && raw.expiryDate.trim() ? raw.expiryDate.trim() : undefined,
    featured: Boolean(raw.featured),
    pinned: Boolean(raw.pinned),
    supplierId:
      typeof raw.supplierId === 'string' && raw.supplierId.trim() ? raw.supplierId.trim() : undefined,
    supplierName:
      typeof raw.supplierName === 'string' && raw.supplierName.trim()
        ? raw.supplierName.trim()
        : undefined,
  };
}

function normalizeOrder(id: string, raw: Record<string, unknown>): Order {
  const rawStatus = String(raw.status ?? 'pending').toLowerCase();
  const statusMap: Record<string, Order['status']> = {
    pending: 'pending',
    confirmed: 'confirmed',
    processing: 'confirmed',
    delivering: 'delivering',
    shipped: 'delivering',
    delivered: 'delivered',
    completed: 'delivered',
    cancelled: 'cancelled',
    canceled: 'cancelled',
  };
  const status: Order['status'] = statusMap[rawStatus] ?? 'pending';
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  const items = itemsRaw.map((it, i) => {
    const obj = (it ?? {}) as Record<string, unknown>;
    const price = Number(obj.price ?? 0) || 0;
    const rawDisc = Number(obj.discountPrice ?? 0);
    return {
      productId: String(obj.productId ?? obj.id ?? `item-${i}`),
      name: String(obj.name ?? 'পণ্য').trim(),
      price,
      discountPrice: rawDisc > 0 && rawDisc < price ? rawDisc : undefined,
      unit: String(obj.unit ?? '১ পিস'),
      imageUrl: String(obj.imageUrl ?? obj.image ?? ''),
      quantity: Math.max(1, Number(obj.quantity ?? obj.qty ?? 1) || 1),
    };
  });

  const createdRaw = raw.createdAt;
  let createdAt = new Date().toISOString();
  if (typeof createdRaw === 'string' && !Number.isNaN(Date.parse(createdRaw))) {
    createdAt = createdRaw;
  } else if (
    createdRaw &&
    typeof createdRaw === 'object' &&
    'toDate' in createdRaw &&
    typeof (createdRaw as { toDate: () => Date }).toDate === 'function'
  ) {
    createdAt = (createdRaw as { toDate: () => Date }).toDate().toISOString();
  }

  const pmName = String(raw.paymentMethodName ?? raw.paymentMethod ?? 'ক্যাশ অন ডেলিভারি');
  const pmLower = pmName.toLowerCase();
  const paymentMethodType: PaymentMethod['type'] =
    (raw.paymentMethodType as PaymentMethod['type']) ??
    (pmLower.includes('qr')
      ? 'bangla_qr'
      : pmLower.includes('bkash')
        ? 'bkash'
        : pmLower.includes('nagad')
          ? 'nagad'
          : pmLower.includes('bank')
            ? 'bank'
            : 'cod');

  return {
    id,
    paymentLink: String(raw.paymentLink ?? `/?pay=${id}`),
    customerName: String(raw.customerName ?? raw.name ?? 'গ্রাহক').trim(),
    customerPhone: String(raw.customerPhone ?? raw.phone ?? '').trim(),
    customerAddress: String(raw.customerAddress ?? raw.address ?? '').trim(),
    deliveryNote: typeof raw.deliveryNote === 'string' ? raw.deliveryNote : undefined,
    location: (raw.location as Order['location']) ?? null,
    items,
    subtotal: Number(raw.subtotal ?? raw.total ?? 0) || 0,
    productSavings: Number(raw.productSavings ?? 0) || 0,
    couponCode: typeof raw.couponCode === 'string' ? raw.couponCode : undefined,
    couponDiscount: Number(raw.couponDiscount ?? 0) || 0,
    deliveryFee: Number(raw.deliveryFee ?? 20) || 0,
    total: Number(raw.total ?? 0) || 0,
    paymentMethodId: String(raw.paymentMethodId ?? paymentMethodType),
    paymentMethodName: pmName,
    paymentMethodType,
    transactionId: typeof raw.transactionId === 'string' ? raw.transactionId : undefined,
    paymentStatus: (raw.paymentStatus as Order['paymentStatus']) ?? (paymentMethodType === 'cod' ? 'cod' : 'paid_submitted'),
    status,
    createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt,
  };
}

export async function safeUpsertDoc<T extends { id: string }>(
  collectionName: string,
  item: T,
): Promise<{ synced: boolean; error?: string }> {
  try {
    const payload = stripUndefined(item);
    // Keep compatibility with existing abdullah-store-v1 field names
    if (collectionName === 'products' || collectionName === 'categories') {
      if (typeof payload.imageUrl === 'string' && payload.imageUrl) {
        payload.image = payload.imageUrl;
      }
    }
    await setDoc(doc(db, collectionName, item.id), payload, { merge: true });
    return { synced: true };
  } catch (err) {
    const info = formatFirestoreError(err, OperationType.WRITE, `${collectionName}/${item.id}`);
    return { synced: false, error: info.error };
  }
}

export async function safeDeleteDoc(
  collectionName: string,
  id: string,
): Promise<{ synced: boolean; error?: string }> {
  try {
    await deleteDoc(doc(db, collectionName, id));
    return { synced: true };
  } catch (err) {
    const info = formatFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    return { synced: false, error: info.error };
  }
}

export async function saveSettingsToCloud(settings: StoreSettings): Promise<{ synced: boolean; error?: string }> {
  writeLocal(STORAGE_KEYS.settings, settings);
  try {
    await setDoc(doc(db, 'settings', 'store'), stripUndefined(settings), { merge: true });
    return { synced: true };
  } catch (err) {
    const info = formatFirestoreError(err, OperationType.WRITE, 'settings/store');
    return { synced: false, error: info.error };
  }
}

export async function fetchPublicStoreData(): Promise<{
  data: Partial<StoreSnapshot>;
  synced: boolean;
}> {
  try {
    const [bSnap, cSnap, pSnap, dSnap, pmSnap, sSnap] = await Promise.all([
      getDocs(query(collection(db, 'banners'), limit(30))),
      getDocs(query(collection(db, 'categories'), limit(60))),
      getDocs(query(collection(db, 'products'), limit(300))),
      getDocs(query(collection(db, 'discounts'), limit(50))),
      getDocs(query(collection(db, 'paymentMethods'), limit(30))),
      getDocs(query(collection(db, 'settings'), limit(5))),
    ]);

    const data: Partial<StoreSnapshot> = {};
    if (!bSnap.empty) {
      data.banners = bSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Banner)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    const categoryByName = new Map<string, string>();
    if (!cSnap.empty) {
      data.categories = cSnap.docs
        .map((d, idx) => normalizeCategory(d.id, d.data() as Record<string, unknown>, idx))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      for (const cat of data.categories) {
        categoryByName.set(cat.name.toLowerCase(), cat.id);
      }
    }
    if (!pSnap.empty) {
      data.products = pSnap.docs
        .map((d) => normalizeProduct(d.id, d.data() as Record<string, unknown>, categoryByName))
        .filter((p) => p.name && p.price > 0);
    }
    if (!dSnap.empty) {
      data.discounts = dSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as DiscountCoupon);
    }
    if (!pmSnap.empty) {
      data.paymentMethods = pmSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as PaymentMethod);
    }
    const storeDoc = sSnap.docs.find((d) => d.id === 'store');
    if (storeDoc) {
      const remoteSettings = storeDoc.data() as Partial<StoreSettings>;
      data.settings = {
        ...DEFAULT_SETTINGS,
        ...remoteSettings,
        socialLinks:
          Array.isArray(remoteSettings.socialLinks) && remoteSettings.socialLinks.length > 0
            ? remoteSettings.socialLinks
            : DEFAULT_SETTINGS.socialLinks,
      };
    }
    saveSnapshotLocal(data);
    return { data, synced: true };
  } catch {
    return { data: {}, synced: false };
  }
}

export async function fetchAdminCollections(): Promise<{
  orders?: Order[];
  suppliers?: Supplier[];
  dues?: DueCustomer[];
  synced: boolean;
}> {
  try {
    const [oSnap, supSnap, dueSnap] = await Promise.all([
      getDocs(query(collection(db, 'orders'), limit(200))),
      getDocs(query(collection(db, 'suppliers'), limit(150))),
      getDocs(query(collection(db, 'dues'), limit(250))),
    ]);
    const orders = oSnap.docs
      .map((d) => normalizeOrder(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const suppliers = supSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Supplier);
    const dues = dueSnap.docs.map((d) => {
      const raw = d.data() as Partial<DueCustomer>;
      return {
        id: d.id,
        name: String(raw.name ?? '').trim(),
        phone: String(raw.phone ?? '').trim(),
        address: raw.address ? String(raw.address) : undefined,
        notes: raw.notes ? String(raw.notes) : undefined,
        entries: Array.isArray(raw.entries) ? raw.entries : [],
        createdAt: String(raw.createdAt ?? new Date().toISOString()),
        updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
      };
    });

    if (orders.length > 0) writeLocal(STORAGE_KEYS.orders, orders);
    if (suppliers.length > 0) writeLocal(STORAGE_KEYS.suppliers, suppliers);
    if (dues.length > 0) writeLocal(STORAGE_KEYS.dues, dues);
    return {
      orders: oSnap.empty ? undefined : orders,
      suppliers: supSnap.empty ? undefined : suppliers,
      dues: dueSnap.empty ? undefined : dues,
      synced: true,
    };
  } catch {
    return { synced: false };
  }
}

/**
 * Searches Firestore orders by exact Order ID (doc ID) or substring match on Order ID / phone number.
 */
export async function fetchOrderFromCloud(queryStr: string): Promise<Order[]> {
  const cleaned = queryStr.trim();
  if (!cleaned) return [];
  const lower = cleaned.toLowerCase();
  const digits = cleaned.replace(/\D/g, '');
  const found = new Map<string, Order>();

  try {
    // Try direct document lookup first (fast exact ID match)
    const directCandidates = Array.from(new Set([cleaned, cleaned.toUpperCase()]));
    for (const cid of directCandidates) {
      const snap = await getDoc(doc(db, 'orders', cid));
      if (snap.exists()) {
        const order = normalizeOrder(snap.id, snap.data() as Record<string, unknown>);
        found.set(order.id, order);
      }
    }

    // If not found by exact ID or if searching by phone/partial ID, scan recent orders
    if (found.size === 0 || digits.length >= 6) {
      const oSnap = await getDocs(query(collection(db, 'orders'), limit(200)));
      for (const d of oSnap.docs) {
        const order = normalizeOrder(d.id, d.data() as Record<string, unknown>);
        const orderDigits = order.customerPhone.replace(/\D/g, '');
        if (
          order.id.toLowerCase().includes(lower) ||
          (digits.length >= 6 && orderDigits.includes(digits))
        ) {
          found.set(order.id, order);
        }
      }
    }
  } catch {
    // Offline or permission fallback — caller merges with local orders
  }

  return Array.from(found.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function seedDatabaseExplicit(snapshot: StoreSnapshot): Promise<{ synced: boolean; message: string }> {
  try {
    const batch = writeBatch(db);
    for (const b of snapshot.banners) {
      batch.set(doc(db, 'banners', b.id), stripUndefined(b));
    }
    for (const c of snapshot.categories) {
      batch.set(doc(db, 'categories', c.id), stripUndefined(c));
    }
    for (const p of snapshot.products) {
      batch.set(doc(db, 'products', p.id), stripUndefined(p));
    }
    for (const d of snapshot.discounts) {
      batch.set(doc(db, 'discounts', d.id), stripUndefined(d));
    }
    for (const pm of snapshot.paymentMethods) {
      batch.set(doc(db, 'paymentMethods', pm.id), stripUndefined(pm));
    }
    for (const sup of snapshot.suppliers) {
      batch.set(doc(db, 'suppliers', sup.id), stripUndefined(sup));
    }
    batch.set(doc(db, 'settings', 'store'), stripUndefined(snapshot.settings));
    await batch.commit();
    return { synced: true, message: 'সব ডিফল্ট ডাটা সফলভাবে ফায়ারবেসে আপলোড হয়েছে!' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      synced: false,
      message: `ফায়ারবেসে আপলোড করা যায়নি (${msg})। Firestore Rules এবং Database চালু আছে কি না যাচাই করুন।`,
    };
  }
}

// Live Support Chat storage + Firestore real-time sync
export function loadLocalChats(): SupportChat[] {
  return readLocal<SupportChat[]>(STORAGE_KEYS.chats, SEED_CHATS);
}

export function loadLocalChatMessages(chatId: string): ChatMessage[] {
  const all = readLocal<Record<string, ChatMessage[]>>(STORAGE_KEYS.chatMessages, {});
  return all[chatId] ?? [];
}

function saveLocalChatMessage(chat: SupportChat, msg: ChatMessage): void {
  const chats = loadLocalChats();
  const idx = chats.findIndex((c) => c.id === chat.id);
  if (idx >= 0) {
    chats[idx] = chat;
  } else {
    chats.unshift(chat);
  }
  chats.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  writeLocal(STORAGE_KEYS.chats, chats);

  const all = readLocal<Record<string, ChatMessage[]>>(STORAGE_KEYS.chatMessages, {});
  const list = all[chat.id] ?? [];
  if (!list.some((m) => m.id === msg.id)) {
    all[chat.id] = [...list, msg];
    writeLocal(STORAGE_KEYS.chatMessages, all);
  }
}

export function markChatReadLocal(chatId: string): SupportChat[] {
  const chats = loadLocalChats().map((c) => (c.id === chatId ? { ...c, unreadAdmin: 0 } : c));
  writeLocal(STORAGE_KEYS.chats, chats);
  updateDoc(doc(db, 'supportChats', chatId), { unreadAdmin: 0 }).catch(() => {});
  return chats;
}

export async function sendSupportMessage(params: {
  chatId: string;
  customerName: string;
  customerPhone: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  existingChat?: SupportChat;
}): Promise<{ chat: SupportChat; message: ChatMessage; synced: boolean }> {
  const now = new Date().toISOString();
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const message: ChatMessage = {
    id: msgId,
    chatId: params.chatId,
    sender: params.sender,
    senderName: params.senderName,
    text: params.text.trim(),
    createdAt: now,
  };

  const unreadAdmin =
    params.sender === 'customer' ? (params.existingChat?.unreadAdmin ?? 0) + 1 : 0;

  const chat: SupportChat = {
    id: params.chatId,
    customerName: params.customerName.trim() || params.existingChat?.customerName || 'সম্মানিত গ্রাহক',
    customerPhone: params.customerPhone.trim() || params.existingChat?.customerPhone || '',
    lastMessage: message.text,
    lastSender: params.sender,
    unreadAdmin,
    createdAt: params.existingChat?.createdAt ?? now,
    updatedAt: now,
  };

  saveLocalChatMessage(chat, message);

  try {
    await setDoc(doc(db, 'supportChats', chat.id), stripUndefined(chat), { merge: true });
    await setDoc(doc(db, 'supportChats', chat.id, 'messages', message.id), stripUndefined(message));
    return { chat, message, synced: true };
  } catch {
    return { chat, message, synced: false };
  }
}

export function subscribeSupportChats(
  onChats: (chats: SupportChat[]) => void,
): () => void {
  try {
    const q = query(collection(db, 'supportChats'), orderBy('updatedAt', 'desc'), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SupportChat);
        if (remote.length > 0) {
          writeLocal(STORAGE_KEYS.chats, remote);
          onChats(remote);
        }
      },
      () => {
        onChats(loadLocalChats());
      },
    );
  } catch {
    return () => {};
  }
}

export function subscribeChatMessages(
  chatId: string,
  onMessages: (msgs: ChatMessage[]) => void,
): () => void {
  if (!chatId) return () => {};
  try {
    const q = query(
      collection(db, 'supportChats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    return onSnapshot(
      q,
      (snap) => {
        const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ChatMessage);
        if (remote.length > 0) {
          const all = readLocal<Record<string, ChatMessage[]>>(STORAGE_KEYS.chatMessages, {});
          all[chatId] = remote;
          writeLocal(STORAGE_KEYS.chatMessages, all);
          onMessages(remote);
        }
      },
      () => {
        onMessages(loadLocalChatMessages(chatId));
      },
    );
  } catch {
    return () => {};
  }
}
