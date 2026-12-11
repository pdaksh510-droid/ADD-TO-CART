import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_QUESTIONS,
  SEED_REVIEWS,
} from '../data/seedCatalog';
import type {
  Address,
  CartItem,
  Category,
  Coupon,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductQuestion,
  Review,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreContextValue {
  // Auth
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isEmailVerified: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  updateUserProfileData: (data: { displayName: string; phone: string; defaultLocation: string }) => Promise<void>;

  // Theme & Location
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  deliveryLocation: string;
  setDeliveryLocation: (loc: string) => void;

  // Catalog
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  reviews: Review[];
  questions: ProductQuestion[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;

  // Cart & Wishlist
  cartItems: CartItem[];
  savedItems: CartItem[];
  wishlistIds: string[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, qty?: number, color?: string, size?: string) => Promise<void>;
  updateCartQuantity: (cartItemId: string, qty: number) => Promise<void>;
  removeFromCart: (cartItemId: string) => Promise<void>;
  toggleSaveForLater: (cartItemId: string) => Promise<void>;
  clearActiveCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;

  // Quick View, Recently Viewed & Compare
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  recentlyViewedIds: string[];
  trackProductView: (productId: string) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  compareDrawerOpen: boolean;
  setCompareDrawerOpen: (open: boolean) => void;

  // Addresses & Orders
  addresses: Address[];
  saveAddress: (address: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Address | null>;
  deleteAddress: (addressId: string) => Promise<void>;
  orders: Order[];
  allOrders: Order[];
  allUsers: UserProfile[];
  ordersLoading: boolean;
  refreshOrders: () => Promise<void>;
  createOrderRecord: (orderData: Omit<Order, 'createdAt' | 'updatedAt'>) => Promise<Order>;
  cancelCustomerOrder: (orderId: string, reason: string) => Promise<void>;
  requestOrderReturn: (orderId: string, reason: string) => Promise<void>;

  // Reviews & Q&A
  submitReview: (productId: string, rating: number, title: string, comment: string) => Promise<void>;
  submitQuestion: (productId: string, question: string) => Promise<void>;
  answerQuestion: (questionId: string, answer: string) => Promise<void>;

  // Admin Operations
  seedCatalogToFirestore: () => Promise<void>;
  saveProductAdmin: (product: Product, isNew: boolean) => Promise<void>;
  deleteProductAdmin: (productId: string) => Promise<void>;
  saveCategoryAdmin: (category: Category, isNew: boolean) => Promise<void>;
  deleteCategoryAdmin: (categoryId: string) => Promise<void>;
  saveCouponAdmin: (coupon: Coupon, isNew: boolean) => Promise<void>;
  deleteCouponAdmin: (code: string) => Promise<void>;
  updateOrderStatusAdmin: (orderId: string, status: OrderStatus, paymentStatus: PaymentStatus, trackingNumber: string) => Promise<void>;
  loadAdminCollections: () => Promise<void>;

  // Notifications
  toasts: ToastMessage[];
  notify: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const ADMIN_BOOTSTRAP_EMAIL = 'pdaksh510@gmail.com';
const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('shopnova_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [deliveryLocation, setDeliveryLocationState] = useState<string>(
    () => localStorage.getItem('shopnova_location') || 'San Francisco, CA 94107'
  );

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [questions, setQuestions] = useState<ProductQuestion[]>(SEED_QUESTIONS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [allCartItems, setAllCartItems] = useState<CartItem[]>(() =>
    safeParse<CartItem[]>(localStorage.getItem('shopnova_cart'), [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    safeParse<string[]>(localStorage.getItem('shopnova_wishlist'), [])
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    safeParse<string[]>(localStorage.getItem('shopnova_recent'), ['prod_px9_headphones', 'prod_novabook_pro', 'prod_gooseneck_kettle'])
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [compareDrawerOpen, setCompareDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('shopnova_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setDeliveryLocation = useCallback((loc: string) => {
    const cleaned = loc.trim().slice(0, 120) || 'San Francisco, CA 94107';
    setDeliveryLocationState(cleaned);
    localStorage.setItem('shopnova_location', cleaned);
  }, []);

  const isEmailVerified = Boolean(user?.emailVerified);
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL || isAdminDoc || userProfile?.role === 'admin')
  );

  // Load public catalog from Firestore (merges cleanly with seed catalog so store is always rich)
  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [prodSnap, catSnap, revSnap, qaSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), limit(100))),
        getDocs(query(collection(db, 'categories'), limit(50))),
        getDocs(query(collection(db, 'reviews'), limit(100))),
        getDocs(query(collection(db, 'questions'), limit(100))),
      ]);

      if (!prodSnap.empty) {
        const fsProducts = prodSnap.docs.map((d) => d.data() as Product);
        setProducts(fsProducts);
      } else {
        setProducts(SEED_PRODUCTS);
      }

      if (!catSnap.empty) {
        setCategories(catSnap.docs.map((d) => d.data() as Category));
      } else {
        setCategories(SEED_CATEGORIES);
      }

      const fsReviews = revSnap.docs.map((d) => d.data() as Review);
      const mergedReviews = [...fsReviews, ...SEED_REVIEWS.filter((sr) => !fsReviews.some((fr) => fr.id === sr.id))];
      setReviews(mergedReviews);

      const fsQuestions = qaSnap.docs.map((d) => d.data() as ProductQuestion);
      const mergedQuestions = [...fsQuestions, ...SEED_QUESTIONS.filter((sq) => !fsQuestions.some((fq) => fq.id === sq.id))];
      setQuestions(mergedQuestions);
    } catch (error) {
      console.warn('Catalog read fallback to seed data:', error);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Persist local cart & wishlist for guest / instant UX
  useEffect(() => {
    localStorage.setItem('shopnova_cart', JSON.stringify(allCartItems));
  }, [allCartItems]);

  useEffect(() => {
    localStorage.setItem('shopnova_wishlist', JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  useEffect(() => {
    localStorage.setItem('shopnova_recent', JSON.stringify(recentlyViewedIds));
  }, [recentlyViewedIds]);

  // Ensure Firestore User Profile exists for verified signed-in user
  const ensureUserProfileDoc = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const profile = snap.data() as UserProfile;
        setUserProfile(profile);
        if (profile.defaultLocation) {
          setDeliveryLocationState(profile.defaultLocation);
        }
        return profile;
      }
      if (!firebaseUser.emailVerified) {
        const tempProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Shopper',
          email: firebaseUser.email || '',
          role: 'customer',
        };
        setUserProfile(tempProfile);
        return tempProfile;
      }
      const newProfile: UserProfile = {
        uid: firebaseUser.uid,
        displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Shopper').slice(0, 120),
        email: (firebaseUser.email || '').slice(0, 200),
        phone: '',
        photoURL: (firebaseUser.photoURL || '').slice(0, 500),
        defaultLocation: deliveryLocation.slice(0, 120),
        role: 'customer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      setUserProfile(newProfile);
      return newProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, [deliveryLocation]);

  // Load user-owned data (addresses, orders, cart, wishlist)
  const loadUserCollections = useCallback(async (firebaseUser: User) => {
    setOrdersLoading(true);
    try {
      const [addrSnap, orderSnap, cartSnap, wishSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', firebaseUser.uid, 'addresses'), limit(20))),
        getDocs(query(collection(db, 'orders'), where('userId', '==', firebaseUser.uid), limit(50))),
        getDocs(query(collection(db, 'users', firebaseUser.uid, 'cart'), limit(50))),
        getDocs(query(collection(db, 'users', firebaseUser.uid, 'wishlist'), limit(50))),
      ]);

      setAddresses(addrSnap.docs.map((d) => d.data() as Address));
      const fetchedOrders = orderSnap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
          const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
          return tb - ta;
        });
      setOrders(fetchedOrders);

      if (!cartSnap.empty) {
        const fsCart = cartSnap.docs.map((d) => d.data() as CartItem);
        setAllCartItems(fsCart);
      }
      if (!wishSnap.empty) {
        setWishlistIds(wishSnap.docs.map((d) => (d.data() as { productId: string }).productId));
      }

      // Check optional /admins/{uid} registry
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        setIsAdminDoc(adminSnap.exists());
      } catch {
        setIsAdminDoc(false);
      }
    } catch (error) {
      console.error('Failed loading user collections:', error);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!user) return;
    try {
      const orderSnap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50))
      );
      const fetched = orderSnap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
          const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
          return tb - ta;
        });
      setOrders(fetched);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  }, [user]);

  const loadAdminCollections = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [ordSnap, usrSnap, cpnSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'coupons'), limit(50))),
      ]);
      const fetchedOrders = ordSnap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
          const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
          return tb - ta;
        });
      setAllOrders(fetchedOrders);
      setAllUsers(usrSnap.docs.map((d) => d.data() as UserProfile));
      if (!cpnSnap.empty) {
        setCoupons(cpnSnap.docs.map((d) => d.data() as Coupon));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin-collections');
    }
  }, [isAdmin]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureUserProfileDoc(firebaseUser);
          await loadUserCollections(firebaseUser);
        } catch (err) {
          console.error('Auth sync error:', err);
        }
      } else {
        setUserProfile(null);
        setIsAdminDoc(false);
        setAddresses([]);
        setOrders([]);
        setAllOrders([]);
        setAllUsers([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserProfileDoc, loadUserCollections]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminCollections();
    }
  }, [isAdmin, loadAdminCollections]);

  // Auth actions
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    notify('Signed in with Google.', 'success');
  }, [notify]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      notify('Welcome back to Add to Cart.', 'success');
    },
    [notify]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Verification email may be throttled in test environments
      }
      notify('Account created. Please check your inbox to verify your email.', 'success');
    },
    [notify]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    notify('You have been signed out.', 'info');
  }, [notify]);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      notify('Password reset instructions sent to your email.', 'success');
    },
    [notify]
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    notify('Verification email sent. Check your inbox and spam folder.', 'success');
  }, [notify]);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    setUser({ ...auth.currentUser });
    if (auth.currentUser.emailVerified) {
      await ensureUserProfileDoc(auth.currentUser);
      await loadUserCollections(auth.currentUser);
      notify('Email verification confirmed!', 'success');
    } else {
      notify('Email is not verified yet. Please click the link in your inbox.', 'info');
    }
  }, [ensureUserProfileDoc, loadUserCollections, notify]);

  const updateUserProfileData = useCallback(
    async (data: { displayName: string; phone: string; defaultLocation: string }) => {
      if (!user || !user.emailVerified) {
        notify('Please verify your email before updating your profile.', 'error');
        return;
      }
      const path = `users/${user.uid}`;
      try {
        const cleaned = {
          displayName: data.displayName.trim().slice(0, 120),
          phone: data.phone.trim().slice(0, 32),
          defaultLocation: data.defaultLocation.trim().slice(0, 120),
          updatedAt: serverTimestamp(),
        };
        await updateDoc(doc(db, 'users', user.uid), cleaned);
        await updateProfile(user, { displayName: cleaned.displayName });
        setUserProfile((prev) => (prev ? { ...prev, ...cleaned } : prev));
        setDeliveryLocation(cleaned.defaultLocation);
        notify('Profile updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, notify, setDeliveryLocation]
  );

  // Cart & Wishlist Actions
  const cartItems = useMemo(() => allCartItems.filter((i) => !i.savedForLater), [allCartItems]);
  const savedItems = useMemo(() => allCartItems.filter((i) => i.savedForLater), [allCartItems]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      return sum + (prod ? prod.price * item.quantity : 0);
    }, 0);
  }, [cartItems, products]);

  const syncCartItemToFirestore = useCallback(
    async (item: CartItem) => {
      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}/cart/${item.id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'cart', item.id), {
          id: item.id,
          userId: user.uid,
          productId: item.productId,
          quantity: item.quantity,
          selectedColor: item.selectedColor.slice(0, 64),
          selectedSize: item.selectedSize.slice(0, 64),
          savedForLater: item.savedForLater,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Cart sync skipped:', path, error);
      }
    },
    [user]
  );

  const addToCart = useCallback(
    async (product: Product, qty = 1, color?: string, size?: string) => {
      if (product.stock <= 0) {
        notify('This item is currently out of stock.', 'error');
        return;
      }
      const chosenColor = (color || product.colors[0] || 'Standard').slice(0, 64);
      const chosenSize = (size || product.sizes[0] || 'Standard').slice(0, 64);
      const safeKey = `${product.id}_${chosenColor}_${chosenSize}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);

      let updatedItem: CartItem | null = null;
      setAllCartItems((prev) => {
        const existing = prev.find((i) => i.id === safeKey && !i.savedForLater);
        if (existing) {
          const nextQty = Math.min(99, Math.min(product.stock, existing.quantity + qty));
          updatedItem = { ...existing, quantity: nextQty };
          return prev.map((i) => (i.id === safeKey && !i.savedForLater ? updatedItem! : i));
        }
        updatedItem = {
          id: safeKey,
          userId: user?.uid,
          productId: product.id,
          quantity: Math.min(99, Math.min(product.stock, Math.max(1, qty))),
          selectedColor: chosenColor,
          selectedSize: chosenSize,
          savedForLater: false,
        };
        return [...prev, updatedItem];
      });

      if (updatedItem) {
        await syncCartItemToFirestore(updatedItem);
      }
      notify(`Added "${product.title.slice(0, 42)}" to cart.`, 'success');
    },
    [notify, syncCartItemToFirestore, user?.uid]
  );

  const updateCartQuantity = useCallback(
    async (cartItemId: string, qty: number) => {
      const clamped = Math.max(1, Math.min(99, Math.floor(qty)));
      let target: CartItem | null = null;
      setAllCartItems((prev) =>
        prev.map((item) => {
          if (item.id === cartItemId) {
            target = { ...item, quantity: clamped };
            return target;
          }
          return item;
        })
      );
      if (target) {
        await syncCartItemToFirestore(target);
      }
    },
    [syncCartItemToFirestore]
  );

  const removeFromCart = useCallback(
    async (cartItemId: string) => {
      setAllCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
      if (user && user.emailVerified) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'cart', cartItemId));
        } catch (error) {
          console.warn('Cart remove sync failed:', error);
        }
      }
      notify('Removed item from cart.', 'info');
    },
    [notify, user]
  );

  const toggleSaveForLater = useCallback(
    async (cartItemId: string) => {
      let target: CartItem | null = null;
      setAllCartItems((prev) =>
        prev.map((item) => {
          if (item.id === cartItemId) {
            target = { ...item, savedForLater: !item.savedForLater };
            return target;
          }
          return item;
        })
      );
      if (target) {
        await syncCartItemToFirestore(target);
        notify((target as CartItem).savedForLater ? 'Saved for later.' : 'Moved back to cart.', 'info');
      }
    },
    [notify, syncCartItemToFirestore]
  );

  const clearActiveCart = useCallback(async () => {
    const activeIds = allCartItems.filter((i) => !i.savedForLater).map((i) => i.id);
    setAllCartItems((prev) => prev.filter((i) => i.savedForLater));
    if (user && user.emailVerified && activeIds.length > 0) {
      const batch = writeBatch(db);
      activeIds.forEach((id) => batch.delete(doc(db, 'users', user.uid, 'cart', id)));
      try {
        await batch.commit();
      } catch (error) {
        console.warn('Clear cart sync failed:', error);
      }
    }
  }, [allCartItems, user]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      if (user && user.emailVerified) {
        const ref = doc(db, 'users', user.uid, 'wishlist', productId);
        try {
          if (exists) {
            await deleteDoc(ref);
          } else {
            await setDoc(ref, {
              id: productId,
              userId: user.uid,
              productId,
              addedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          console.warn('Wishlist sync skipped:', error);
        }
      }
      notify(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    },
    [wishlistIds, user, notify]
  );

  // Recently Viewed & Compare
  const trackProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 12));
  }, []);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId);
        }
        if (prev.length >= 4) {
          notify('You can compare up to 4 products at once.', 'info');
          return prev;
        }
        notify('Added to price comparison.', 'info');
        return [...prev, productId];
      });
    },
    [notify]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  // Addresses
  const saveAddress = useCallback(
    async (
      addrInput: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<Address | null> => {
      if (!user || !user.emailVerified) {
        notify('Sign in with a verified account to save delivery addresses.', 'error');
        return null;
      }
      const id = existingId || `addr_${Date.now().toString(36)}`;
      const path = `users/${user.uid}/addresses/${id}`;
      const existing = addresses.find((a) => a.id === id);
      const payload = {
        id,
        userId: user.uid,
        label: addrInput.label.trim().slice(0, 40),
        fullName: addrInput.fullName.trim().slice(0, 120),
        phone: addrInput.phone.trim().slice(0, 32),
        street: addrInput.street.trim().slice(0, 240),
        city: addrInput.city.trim().slice(0, 100),
        state: addrInput.state.trim().slice(0, 100),
        postalCode: addrInput.postalCode.trim().slice(0, 24),
        country: addrInput.country.trim().slice(0, 80),
        isDefault: Boolean(addrInput.isDefault),
        createdAt: existing?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', user.uid, 'addresses', id), {
            label: payload.label,
            fullName: payload.fullName,
            phone: payload.phone,
            street: payload.street,
            city: payload.city,
            state: payload.state,
            postalCode: payload.postalCode,
            country: payload.country,
            isDefault: payload.isDefault,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'addresses', id), payload);
        }
        const savedObj: Address = { ...payload };
        setAddresses((prev) =>
          existing ? prev.map((a) => (a.id === id ? savedObj : a)) : [...prev, savedObj]
        );
        notify(existing ? 'Address updated.' : 'Delivery address saved.', 'success');
        return savedObj;
      } catch (error) {
        handleFirestoreError(error, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [addresses, notify, user]
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!user) return;
      const path = `users/${user.uid}/addresses/${addressId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'addresses', addressId));
        setAddresses((prev) => prev.filter((a) => a.id !== addressId));
        notify('Address removed.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [notify, user]
  );

  // Orders
  const createOrderRecord = useCallback(
    async (orderData: Omit<Order, 'createdAt' | 'updatedAt'>): Promise<Order> => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with a verified account to place an order.');
      }
      const path = `orders/${orderData.id}`;
      const payload = {
        ...orderData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'orders', orderData.id), payload);
        const created: Order = { ...orderData, createdAt: { seconds: Math.floor(Date.now() / 1000) } };
        setOrders((prev) => [created, ...prev]);
        if (isAdmin) {
          setAllOrders((prev) => [created, ...prev]);
        }
        await clearActiveCart();
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [clearActiveCart, isAdmin, user]
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string, reason: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const path = `orders/${orderId}`;
      const nextSteps = [
        ...target.trackingSteps,
        {
          status: 'cancelled',
          label: 'Order Cancelled by Customer',
          timestamp: new Date().toISOString(),
          completed: true,
          location: 'Online Portal',
        },
      ].slice(0, 10);
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          cancelReason: reason.trim().slice(0, 300),
          trackingSteps: nextSteps,
          updatedAt: serverTimestamp(),
        });
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, status: 'cancelled', cancelReason: reason, trackingSteps: nextSteps } : o
          )
        );
        notify('Order cancelled successfully.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [notify, orders]
  );

  const requestOrderReturn = useCallback(
    async (orderId: string, reason: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const path = `orders/${orderId}`;
      const nextSteps = [
        ...target.trackingSteps,
        {
          status: 'return_requested',
          label: 'Return Requested — Pickup Scheduled',
          timestamp: new Date().toISOString(),
          completed: true,
          location: 'Returns Center',
        },
      ].slice(0, 10);
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'return_requested',
          returnReason: reason.trim().slice(0, 300),
          trackingSteps: nextSteps,
          updatedAt: serverTimestamp(),
        });
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, status: 'return_requested', returnReason: reason, trackingSteps: nextSteps } : o
          )
        );
        notify('Return request submitted. Refund will process upon pickup.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [notify, orders]
  );

  // Reviews & Q&A
  const submitReview = useCallback(
    async (productId: string, rating: number, title: string, comment: string) => {
      if (!user || !user.emailVerified) {
        notify('Sign in with a verified account to write a review.', 'error');
        return;
      }
      const id = `rev_${Date.now().toString(36)}`;
      const hasPurchased = orders.some((o) => o.items.some((i) => i.productId === productId));
      const payload = {
        id,
        productId,
        userId: user.uid,
        userName: (userProfile?.displayName || user.displayName || 'Verified Shopper').slice(0, 120),
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        title: title.trim().slice(0, 140),
        comment: comment.trim().slice(0, 2000),
        verifiedPurchase: hasPurchased,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'reviews', id), payload);
        setReviews((prev) => [{ ...payload, createdAt: new Date().toISOString() }, ...prev]);
        notify('Thank you! Your review has been published.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
      }
    },
    [notify, orders, user, userProfile?.displayName]
  );

  const submitQuestion = useCallback(
    async (productId: string, question: string) => {
      if (!user || !user.emailVerified) {
        notify('Sign in with a verified account to ask a question.', 'error');
        return;
      }
      const id = `qa_${Date.now().toString(36)}`;
      const payload = {
        id,
        productId,
        userId: user.uid,
        userName: (userProfile?.displayName || user.displayName || 'Shopper').slice(0, 120),
        question: question.trim().slice(0, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'questions', id), payload);
        setQuestions((prev) => [{ ...payload, createdAt: new Date().toISOString() }, ...prev]);
        notify('Question posted to the product page.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `questions/${id}`);
      }
    },
    [notify, user, userProfile?.displayName]
  );

  const answerQuestion = useCallback(
    async (questionId: string, answer: string) => {
      if (!user || !user.emailVerified) {
        notify('Sign in to post an answer.', 'error');
        return;
      }
      const answeredBy = isAdmin
        ? 'Add to Cart Specialist'
        : (userProfile?.displayName || user.displayName || 'Community Member').slice(0, 120);
      try {
        await updateDoc(doc(db, 'questions', questionId), {
          answer: answer.trim().slice(0, 1200),
          answeredBy,
          updatedAt: serverTimestamp(),
        });
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, answer: answer.trim(), answeredBy } : q))
        );
        notify('Answer published.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `questions/${questionId}`);
      }
    },
    [isAdmin, notify, user, userProfile?.displayName]
  );

  // Admin Actions
  const seedCatalogToFirestore = useCallback(async () => {
    if (!isAdmin) {
      notify('Admin authorization required.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      SEED_PRODUCTS.forEach((p) => {
        batch.set(doc(db, 'products', p.id), {
          ...p,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_CATEGORIES.forEach((c) => {
        batch.set(doc(db, 'categories', c.id), {
          ...c,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_COUPONS.forEach((cp) => {
        batch.set(doc(db, 'coupons', cp.code), {
          ...cp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await refreshCatalog();
      await loadAdminCollections();
      notify('Seeded 18 products, 14 categories, and 4 coupons to Firestore.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seed-catalog');
    }
  }, [isAdmin, loadAdminCollections, notify, refreshCatalog]);

  const saveProductAdmin = useCallback(
    async (product: Product, isNew: boolean) => {
      if (!isAdmin) return;
      const path = `products/${product.id}`;
      try {
        const cleanDoc = {
          id: product.id,
          slug: product.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 160),
          title: product.title.trim().slice(0, 200),
          brand: product.brand.trim().slice(0, 80),
          category: product.category.trim().slice(0, 80),
          subCategory: (product.subCategory || '').trim().slice(0, 80),
          price: Number(product.price),
          originalPrice: Number(product.originalPrice),
          discountPercent: Math.max(0, Math.min(99, Math.round(Number(product.discountPercent)))),
          rating: Math.max(0, Math.min(5, Number(product.rating || 4.8))),
          reviewCount: Math.max(0, Math.round(Number(product.reviewCount || 0))),
          stock: Math.max(0, Math.round(Number(product.stock))),
          sku: product.sku.trim().slice(0, 64),
          images: product.images.slice(0, 8),
          colors: product.colors.slice(0, 10),
          sizes: product.sizes.slice(0, 10),
          description: product.description.trim().slice(0, 3000),
          specifications: product.specifications || {},
          deliveryEstimate: product.deliveryEstimate.trim().slice(0, 120),
          visualPreset: (product.visualPreset || '').slice(0, 64),
          isFeatured: Boolean(product.isFeatured),
          isTrending: Boolean(product.isTrending),
          isBestSeller: Boolean(product.isBestSeller),
          isFlashSale: Boolean(product.isFlashSale),
          createdAt: isNew ? serverTimestamp() : product.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'products', product.id), cleanDoc);
        setProducts((prev) =>
          isNew ? [product, ...prev] : prev.map((p) => (p.id === product.id ? product : p))
        );
        notify(isNew ? 'Product created in Firestore.' : 'Product updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [isAdmin, notify]
  );

  const deleteProductAdmin = useCallback(
    async (productId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'products', productId));
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        notify('Product deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
      }
    },
    [isAdmin, notify]
  );

  const saveCategoryAdmin = useCallback(
    async (category: Category, isNew: boolean) => {
      if (!isAdmin) return;
      try {
        await setDoc(doc(db, 'categories', category.id), {
          id: category.id,
          slug: category.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 100),
          name: category.name.trim().slice(0, 80),
          description: category.description.trim().slice(0, 300),
          productCount: Number(category.productCount || 0),
          featured: Boolean(category.featured),
          createdAt: isNew ? serverTimestamp() : category.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCategories((prev) =>
          isNew ? [...prev, category] : prev.map((c) => (c.id === category.id ? category : c))
        );
        notify(isNew ? 'Category added.' : 'Category updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `categories/${category.id}`);
      }
    },
    [isAdmin, notify]
  );

  const deleteCategoryAdmin = useCallback(
    async (categoryId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        setCategories((prev) => prev.filter((c) => c.id !== categoryId));
        notify('Category deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
      }
    },
    [isAdmin, notify]
  );

  const saveCouponAdmin = useCallback(
    async (coupon: Coupon, isNew: boolean) => {
      if (!isAdmin) return;
      const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
      try {
        await setDoc(doc(db, 'coupons', code), {
          code,
          description: coupon.description.trim().slice(0, 200),
          discountType: coupon.discountType,
          discountValue: Number(coupon.discountValue),
          minOrderAmount: Number(coupon.minOrderAmount),
          maxDiscount: Number(coupon.maxDiscount),
          active: Boolean(coupon.active),
          usageCount: Number(coupon.usageCount || 0),
          expiresAt: coupon.expiresAt || '2027-12-31',
          createdAt: isNew ? serverTimestamp() : coupon.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCoupons((prev) =>
          isNew
            ? [...prev, { ...coupon, code }]
            : prev.map((c) => (c.code === code ? { ...coupon, code } : c))
        );
        notify(isNew ? `Coupon ${code} created.` : `Coupon ${code} updated.`, 'success');
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `coupons/${code}`);
      }
    },
    [isAdmin, notify]
  );

  const deleteCouponAdmin = useCallback(
    async (code: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'coupons', code));
        setCoupons((prev) => prev.filter((c) => c.code !== code));
        notify(`Coupon ${code} deleted.`, 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `coupons/${code}`);
      }
    },
    [isAdmin, notify]
  );

  const updateOrderStatusAdmin = useCallback(
    async (orderId: string, status: OrderStatus, paymentStatus: PaymentStatus, trackingNumber: string) => {
      if (!isAdmin) return;
      const target = allOrders.find((o) => o.id === orderId) || orders.find((o) => o.id === orderId);
      if (!target) return;
      const labelMap: Record<OrderStatus, string> = {
        placed: 'Order Placed',
        confirmed: 'Order Confirmed by Fulfillment',
        packed: 'Packed & Quality Checked',
        shipped: 'Handed Over to Express Carrier',
        out_for_delivery: 'Out for Local Delivery',
        delivered: 'Delivered to Recipient',
        cancelled: 'Order Cancelled',
        return_requested: 'Return Requested',
        refunded: 'Refund Processed',
      };
      const nextSteps = [
        ...target.trackingSteps,
        {
          status,
          label: labelMap[status],
          timestamp: new Date().toISOString(),
          completed: true,
          location: 'Add to Cart Fulfillment Hub',
        },
      ].slice(-10);

      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          paymentStatus,
          trackingNumber: trackingNumber.trim().slice(0, 64),
          trackingSteps: nextSteps,
          updatedAt: serverTimestamp(),
        });
        const patch = (o: Order) =>
          o.id === orderId ? { ...o, status, paymentStatus, trackingNumber, trackingSteps: nextSteps } : o;
        setAllOrders((prev) => prev.map(patch));
        setOrders((prev) => prev.map(patch));
        notify(`Order ${target.orderNumber} updated to ${status.replace(/_/g, ' ')}.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [allOrders, isAdmin, notify, orders]
  );

  const value: StoreContextValue = {
    user,
    userProfile,
    authReady,
    isAdmin,
    isEmailVerified,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    logout,
    sendPasswordReset,
    resendVerification,
    refreshAuthUser,
    updateUserProfileData,
    theme,
    toggleTheme,
    deliveryLocation,
    setDeliveryLocation,
    products,
    categories,
    coupons,
    reviews,
    questions,
    catalogLoading,
    refreshCatalog,
    cartItems,
    savedItems,
    wishlistIds,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    toggleSaveForLater,
    clearActiveCart,
    toggleWishlist,
    cartDrawerOpen,
    setCartDrawerOpen,
    quickViewProduct,
    setQuickViewProduct,
    recentlyViewedIds,
    trackProductView,
    compareIds,
    toggleCompare,
    clearCompare,
    compareDrawerOpen,
    setCompareDrawerOpen,
    addresses,
    saveAddress,
    deleteAddress,
    orders,
    allOrders,
    allUsers,
    ordersLoading,
    refreshOrders,
    createOrderRecord,
    cancelCustomerOrder,
    requestOrderReturn,
    submitReview,
    submitQuestion,
    answerQuestion,
    seedCatalogToFirestore,
    saveProductAdmin,
    deleteProductAdmin,
    saveCategoryAdmin,
    deleteCategoryAdmin,
    saveCouponAdmin,
    deleteCouponAdmin,
    updateOrderStatusAdmin,
    loadAdminCollections,
    toasts,
    notify,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
