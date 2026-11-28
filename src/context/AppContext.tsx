import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  User,
  Course,
  Enrollment,
  Certificate,
  PaymentRecord,
} from '../types';
import { defaultCourses } from '../lib/seed';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

const BOOTSTRAPPED_ADMIN_EMAIL = 'cm776773934@gmail.com';
const GUEST_ID_KEY = 'd2d_guest_id_v1';
const GUEST_STATE_KEY = 'd2d_guest_state_v1';

interface GuestState {
  enrollments: Enrollment[];
  payments: PaymentRecord[];
  certificates: Certificate[];
}

function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(GUEST_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const created = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(GUEST_ID_KEY, created);
    return created;
  } catch {
    return 'guest_browser_learner';
  }
}

function loadGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STATE_KEY);
    if (!raw) return { enrollments: [], payments: [], certificates: [] };
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
    };
  } catch {
    return { enrollments: [], payments: [], certificates: [] };
  }
}

function saveGuestState(state: GuestState) {
  try {
    localStorage.setItem(GUEST_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface AppContextType {
  user: User | null | undefined; // undefined while auth resolves
  guestId: string;
  activeLearnerId: string;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  // Data
  courses: Course[];
  users: User[];
  enrollments: Enrollment[];
  payments: PaymentRecord[];
  certificates: Certificate[];
  enrollCourse: (courseId: string) => Promise<void>;
  updateProgress: (courseId: string, moduleId: string, isCompleted: boolean) => Promise<void>;
  completeCertificatePayment: (
    courseId: string,
    provider: 'flutterwave' | 'nowpayments',
    reference: string,
    amount: number,
    currency: string
  ) => Promise<void>;
  generateCertificate: (
    courseId: string,
    paymentReference?: string,
    recipientName?: string
  ) => Promise<void>;
  isAdmin: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [guestId] = useState<string>(() => getOrCreateGuestId());
  const [guestState, setGuestState] = useState<GuestState>(() => loadGuestState());

  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [courses] = useState<Course[]>(defaultCourses);
  const [users, setUsers] = useState<User[]>([]);
  const [cloudEnrollments, setCloudEnrollments] = useState<Enrollment[]>([]);
  const [cloudPayments, setCloudPayments] = useState<PaymentRecord[]>([]);
  const [cloudCertificates, setCloudCertificates] = useState<Certificate[]>([]);

  useEffect(() => {
    saveGuestState(guestState);
  }, [guestState]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setFirebaseUser(null);
        setUser(null);
        setIsAdmin(false);
        setUsers([]);
        setCloudEnrollments([]);
        setCloudPayments([]);
        setCloudCertificates([]);
        return;
      }

      setFirebaseUser(fbUser);
      setAuthError(null);

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const adminRef = doc(db, 'admins', fbUser.uid);

        const isPrimaryAdmin =
          fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

        let adminFlag = isPrimaryAdmin;
        if (!adminFlag && fbUser.emailVerified) {
          try {
            const adminSnap = await getDoc(adminRef);
            adminFlag = adminSnap.exists();
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);

        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        }

        if (!userSnap.exists()) {
          const profilePayload = {
            uid: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
            role: adminFlag ? 'admin' : 'student',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, profilePayload);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
          }
          setUser({
            id: fbUser.uid,
            email: profilePayload.email,
            name: profilePayload.name,
            role: profilePayload.role as 'admin' | 'student',
            createdAt: Date.now(),
          });
        } else {
          const data = userSnap.data();
          const effectiveRole = adminFlag ? 'admin' : (data.role as 'admin' | 'student') || 'student';
          setUser({
            id: fbUser.uid,
            email: data.email || fbUser.email || '',
            name: data.name || fbUser.displayName || 'Student',
            role: effectiveRole,
            createdAt: toMillis(data.createdAt),
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Authentication initialization failed.';
        setAuthError(msg);
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Attach real-time Firestore listeners only when authenticated
  useEffect(() => {
    if (!user || !firebaseUser) return;

    const enrollmentsPath = 'enrollments';
    const enrollmentsQuery = isAdmin
      ? query(collection(db, enrollmentsPath))
      : query(collection(db, enrollmentsPath), where('userId', '==', user.id));

    const unsubEnrollments = onSnapshot(
      enrollmentsQuery,
      (snap) => {
        const list: Enrollment[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            courseId: data.courseId,
            userId: data.userId,
            progress: Number(data.progress || 0),
            completedModules: Array.isArray(data.completedModules) ? data.completedModules : [],
            isCompleted: Boolean(data.isCompleted),
            isPaidForCertificate: Boolean(data.isPaidForCertificate),
            paymentProvider: data.paymentProvider || 'none',
            paymentReference: data.paymentReference || '',
            enrolledAt: toMillis(data.enrolledAt),
          };
        });
        setCloudEnrollments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, enrollmentsPath)
    );

    const certificatesPath = 'certificates';
    const certificatesQuery = isAdmin
      ? query(collection(db, certificatesPath))
      : query(collection(db, certificatesPath), where('userId', '==', user.id));

    const unsubCertificates = onSnapshot(
      certificatesQuery,
      (snap) => {
        const list: Certificate[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            courseId: data.courseId,
            courseTitle: data.courseTitle,
            userId: data.userId,
            recipientName: data.recipientName,
            paymentReference: data.paymentReference,
            issuedAt: toMillis(data.issuedAt),
          };
        });
        setCloudCertificates(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, certificatesPath)
    );

    const paymentsPath = 'payments';
    const paymentsQuery = isAdmin
      ? query(collection(db, paymentsPath))
      : query(collection(db, paymentsPath), where('userId', '==', user.id));

    const unsubPayments = onSnapshot(
      paymentsQuery,
      (snap) => {
        const list: PaymentRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            courseId: data.courseId,
            provider: data.provider,
            reference: data.reference,
            amount: Number(data.amount || 0),
            currency: data.currency || 'USD',
            status: data.status || 'verified',
            createdAt: toMillis(data.createdAt),
          };
        });
        setCloudPayments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, paymentsPath)
    );

    let unsubUsers: (() => void) | undefined;
    if (isAdmin) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          const list: User[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              email: data.email || '',
              name: data.name || 'Student',
              role: (data.role as 'admin' | 'student') || 'student',
              createdAt: toMillis(data.createdAt),
            };
          });
          setUsers(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'users')
      );
    }

    return () => {
      unsubEnrollments();
      unsubCertificates();
      unsubPayments();
      if (unsubUsers) unsubUsers();
    };
  }, [user, firebaseUser, isAdmin]);

  const activeLearnerId = user ? user.id : guestId;
  const enrollments = user ? cloudEnrollments : guestState.enrollments;
  const payments = user ? cloudPayments : guestState.payments;
  const certificates = user ? cloudCertificates : guestState.certificates;

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
      setAuthError(message);
      return false;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  const enrollCourse = async (courseId: string) => {
    if (!user) {
      setGuestState((prev) => {
        if (prev.enrollments.some((e) => e.userId === guestId && e.courseId === courseId)) {
          return prev;
        }
        const nextEnrollment: Enrollment = {
          id: `${guestId}_${courseId}`,
          courseId,
          userId: guestId,
          progress: 0,
          completedModules: [],
          isCompleted: false,
          isPaidForCertificate: false,
          paymentProvider: 'none',
          paymentReference: '',
          enrolledAt: Date.now(),
        };
        return { ...prev, enrollments: [...prev.enrollments, nextEnrollment] };
      });
      return;
    }

    const enrollmentId = `${user.id}_${courseId}`;
    const existing = cloudEnrollments.find((e) => e.userId === user.id && e.courseId === courseId);
    if (existing) return;

    const enrollmentRef = doc(db, 'enrollments', enrollmentId);
    try {
      await setDoc(enrollmentRef, {
        id: enrollmentId,
        userId: user.id,
        courseId,
        progress: 0,
        completedModules: [],
        isCompleted: false,
        isPaidForCertificate: false,
        paymentProvider: 'none',
        paymentReference: '',
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `enrollments/${enrollmentId}`);
    }
  };

  const updateProgress = async (
    courseId: string,
    moduleId: string,
    isModuleCompleted: boolean
  ) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;

    if (!user) {
      setGuestState((prev) => {
        const nextEnrollments = [...prev.enrollments];
        let idx = nextEnrollments.findIndex((e) => e.userId === guestId && e.courseId === courseId);
        if (idx === -1) {
          nextEnrollments.push({
            id: `${guestId}_${courseId}`,
            courseId,
            userId: guestId,
            progress: 0,
            completedModules: [],
            isCompleted: false,
            isPaidForCertificate: false,
            paymentProvider: 'none',
            paymentReference: '',
            enrolledAt: Date.now(),
          });
          idx = nextEnrollments.length - 1;
        }

        const current = { ...nextEnrollments[idx] };
        const completedSet = new Set(current.completedModules);
        if (isModuleCompleted) completedSet.add(moduleId);
        else completedSet.delete(moduleId);

        current.completedModules = Array.from(completedSet);
        current.progress = Math.round((current.completedModules.length / course.modules.length) * 100);
        current.isCompleted = current.progress === 100;
        nextEnrollments[idx] = current;

        return { ...prev, enrollments: nextEnrollments };
      });
      return;
    }

    const enrollmentId = `${user.id}_${courseId}`;
    const enrollmentRef = doc(db, 'enrollments', enrollmentId);
    let current = cloudEnrollments.find((e) => e.userId === user.id && e.courseId === courseId);

    if (!current) {
      await enrollCourse(courseId);
      current = {
        id: enrollmentId,
        courseId,
        userId: user.id,
        progress: 0,
        completedModules: [],
        isCompleted: false,
        isPaidForCertificate: false,
        paymentProvider: 'none',
        paymentReference: '',
        enrolledAt: Date.now(),
      };
    }

    const completedSet = new Set(current.completedModules);
    if (isModuleCompleted) completedSet.add(moduleId);
    else completedSet.delete(moduleId);

    const updatedModules = Array.from(completedSet);
    const progress = Math.round((updatedModules.length / course.modules.length) * 100);
    const isCompleted = progress === 100;

    try {
      await updateDoc(enrollmentRef, {
        completedModules: updatedModules,
        progress,
        isCompleted,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${enrollmentId}`);
    }
  };

  const completeCertificatePayment = async (
    courseId: string,
    provider: 'flutterwave' | 'nowpayments',
    reference: string,
    amount: number,
    currency: string
  ) => {
    const sanitizedRef = reference.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);

    if (!user) {
      setGuestState((prev) => {
        const nextEnrollments = prev.enrollments.map((e) =>
          e.userId === guestId && e.courseId === courseId
            ? {
                ...e,
                isPaidForCertificate: true,
                paymentProvider: provider,
                paymentReference: sanitizedRef,
              }
            : e
        );
        const paymentRecord: PaymentRecord = {
          id: sanitizedRef,
          userId: guestId,
          courseId,
          provider,
          reference: sanitizedRef,
          amount,
          currency: currency.toUpperCase(),
          status: 'verified',
          createdAt: Date.now(),
        };
        return {
          ...prev,
          enrollments: nextEnrollments,
          payments: [...prev.payments, paymentRecord],
        };
      });
      return;
    }

    const enrollmentId = `${user.id}_${courseId}`;
    const paymentRef = doc(db, 'payments', sanitizedRef);
    const enrollmentRef = doc(db, 'enrollments', enrollmentId);

    const batch = writeBatch(db);
    batch.set(paymentRef, {
      id: sanitizedRef,
      userId: user.id,
      courseId,
      provider,
      reference: sanitizedRef,
      amount,
      currency: currency.toUpperCase(),
      status: 'verified',
      createdAt: serverTimestamp(),
    });
    batch.update(enrollmentRef, {
      isPaidForCertificate: true,
      paymentProvider: provider,
      paymentReference: sanitizedRef,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `payments/${sanitizedRef}`);
    }
  };

  const generateCertificate = async (
    courseId: string,
    paymentReference?: string,
    recipientName?: string
  ) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;

    if (!user) {
      setGuestState((prev) => {
        if (prev.certificates.some((c) => c.userId === guestId && c.courseId === courseId)) {
          return prev;
        }
        const enrollment = prev.enrollments.find(
          (e) => e.userId === guestId && e.courseId === courseId
        );
        const refToUse = (paymentReference || enrollment?.paymentReference || '')
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 128);
        if (!refToUse) return prev;

        const cert: Certificate = {
          id: `CERT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
          courseId,
          courseTitle: course.title,
          userId: guestId,
          recipientName: recipientName?.trim() || 'Academy Graduate',
          paymentReference: refToUse,
          issuedAt: Date.now(),
        };
        return { ...prev, certificates: [...prev.certificates, cert] };
      });
      return;
    }

    const existingCert = cloudCertificates.find(
      (c) => c.userId === user.id && c.courseId === courseId
    );
    if (existingCert) return;

    const enrollment = cloudEnrollments.find(
      (e) => e.userId === user.id && e.courseId === courseId
    );
    const refToUse = (paymentReference || enrollment?.paymentReference || '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    if (!refToUse) return;

    const certId = `CERT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    const certRef = doc(db, 'certificates', certId);

    try {
      await setDoc(certRef, {
        id: certId,
        courseId,
        courseTitle: course.title,
        userId: user.id,
        recipientName: recipientName?.trim() || user.name,
        paymentReference: refToUse,
        issuedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `certificates/${certId}`);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        guestId,
        activeLearnerId,
        authError,
        signInWithGoogle,
        logout,
        getIdToken,
        courses,
        users,
        enrollments,
        payments,
        certificates,
        enrollCourse,
        updateProgress,
        completeCertificatePayment,
        generateCertificate,
        isAdmin,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
