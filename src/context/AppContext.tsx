'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  MarketplaceItem,
  Booking,
  BookingStatus,
  Guest,
  ChecklistItem,
  EventProject,
  AIEventPlan,
  PurchaseOrder,
  RentalOrder,
  Invoice,
  PaymentRecord,
} from '@/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'vendor' | 'admin' | 'super_admin';
  city: string;
  vendorId?: string | null;
  vendorStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  status?: 'active' | 'suspended';
  createdAt?: string;
  permissions?: string[];
}

interface AppContextType {
  currentUser: AuthUser | null;
  setCurrentUser: (user: AuthUser | null) => void;
  isLoadingAuth: boolean;
  logout: () => Promise<void>;
  switchUserRole: (role: 'customer' | 'vendor' | 'admin' | 'super_admin', email?: string) => Promise<void>;
  city: string;
  setCity: (city: string) => void;
  language: 'en' | 'ur';
  setLanguage: (lang: 'en' | 'ur') => void;
  items: MarketplaceItem[];
  addItem: (item: Partial<MarketplaceItem>) => Promise<void>;
  updateItem: (id: string, updates: Partial<MarketplaceItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  bookings: Booking[];
  refreshBookings: () => Promise<void>;
  addBooking: (booking: Partial<Booking>) => Promise<string>;
  updateBookingStatus: (id: string, status: BookingStatus, extra?: any) => Promise<void>;
  respondQuotation: (id: string, quotationAmount: number, notes?: string) => Promise<void>;
  acceptQuotation: (id: string, paymentMethod?: string) => Promise<void>;
  declineBooking: (id: string, reason?: string) => Promise<void>;
  completeBooking: (id: string) => Promise<void>;
  purchases: PurchaseOrder[];
  rentals: RentalOrder[];
  invoices: Invoice[];
  refreshOrders: () => Promise<void>;
  refreshInvoices: () => Promise<void>;
  createPurchase: (data: any) => Promise<any>;
  createRental: (data: any) => Promise<any>;
  generateBookingInvoice: (bookingId: string) => Promise<any>;
  recordPayment: (data: any) => Promise<any>;
  verifyPayment: (paymentId: string, status?: 'verified' | 'rejected') => Promise<any>;
  guests: Guest[];
  addGuest: (guest: Omit<Guest, 'id'>) => void;
  updateGuestRSVP: (id: string, status: Guest['rsvpStatus']) => void;
  removeGuest: (id: string) => void;
  checklist: ChecklistItem[];
  addChecklistTask: (task: Omit<ChecklistItem, 'id'>) => void;
  toggleChecklistTask: (id: string) => void;
  savedPlan: AIEventPlan | null;
  setSavedPlan: (plan: AIEventPlan | null) => void;
  projects: EventProject[];
  addProject: (proj: Omit<EventProject, 'id'>) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  const [city, setCity] = useState<string>('All Pakistan');
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [rentals, setRentals] = useState<RentalOrder[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [projects, setProjects] = useState<EventProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [savedPlan, setSavedPlan] = useState<AIEventPlan | null>(null);

  // Fetch current user from session
  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth');
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    try {
      const res = await fetch('/api/bookings');
      const data = await res.json();
      if (data.success && data.bookings) {
        setBookings(data.bookings);
      }
    } catch {}
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success) {
        if (data.purchases) setPurchases(data.purchases);
        if (data.rentals) setRentals(data.rentals);
      }
    } catch {}
  }, []);

  const refreshInvoices = useCallback(async () => {
    try {
      const res = await fetch('/api/invoices');
      const data = await res.json();
      if (data.success && data.invoices) {
        setInvoices(data.invoices);
      }
    } catch {}
  }, []);

  const refreshListings = useCallback(async () => {
    try {
      const res = await fetch('/api/listings');
      const data = await res.json();
      if (data.success) {
        // Always update items from DB — even if empty (shows real marketplace state)
        setItems(data.listings || []);
      }
    } catch {}
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      if (data.success) {
        setProjects(data.projects || []);
        setGuests(data.guests || []);
        setChecklist(data.checklist || []);
        if (data.projects?.length > 0 && !activeProjectId) {
          setActiveProjectId(data.projects[0].id);
        }
      }
    } catch {}
  }, [activeProjectId]);

  useEffect(() => {
    fetchCurrentUser();
    refreshListings();

    try {
      const storedCity = localStorage.getItem('mehfilo_city');
      if (storedCity) setCity(storedCity);
      const storedLang = localStorage.getItem('mehfilo_lang');
      if (storedLang === 'ur' || storedLang === 'en') setLanguage(storedLang);
    } catch {}
  }, [fetchCurrentUser, refreshListings]);

  useEffect(() => {
    if (currentUser?.id) {
      refreshBookings();
      refreshOrders();
      refreshInvoices();
      refreshProjects();
    } else {
      setBookings([]);
      setPurchases([]);
      setRentals([]);
      setInvoices([]);
    }
  }, [currentUser?.id, refreshBookings, refreshOrders, refreshInvoices, refreshProjects]);

  // Multi-tab logout synchronization via BroadcastChannel & Storage Event
  useEffect(() => {
    let authChannel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        authChannel = new BroadcastChannel('mehfilo_auth_channel');
        authChannel.onmessage = (event) => {
          if (event.data?.type === 'LOGOUT') {
            setCurrentUser(null);
            setBookings([]);
            setPurchases([]);
            setRentals([]);
            setInvoices([]);
            if (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin')) {
              window.location.replace('/login');
            }
          }
        };
      }
    } catch {}

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'mehfilo_auth_event' && e.newValue?.startsWith('logout:')) {
        setCurrentUser(null);
        setBookings([]);
        setPurchases([]);
        setRentals([]);
        setInvoices([]);
        if (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin')) {
          window.location.replace('/login');
        }
      }
    };

    window.addEventListener('storage', handleStorageEvent);
    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      if (authChannel) authChannel.close();
    };
  }, []);

  const logout = async () => {
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setCurrentUser(null);
      setBookings([]);
      setPurchases([]);
      setRentals([]);
      setInvoices([]);
      try {
        localStorage.removeItem('mehfilo_active_session');
        localStorage.setItem('mehfilo_auth_event', 'logout:' + Date.now());
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const ch = new BroadcastChannel('mehfilo_auth_channel');
          ch.postMessage({ type: 'LOGOUT' });
          ch.close();
        }
      } catch {}
      window.location.replace('/login');
    }
  };

  const switchUserRole = async () => {
    window.location.href = '/login';
  };

  const handleSetCity = (newCity: string) => {
    setCity(newCity);
    try {
      localStorage.setItem('mehfilo_city', newCity);
    } catch {}
  };

  const handleSetLanguage = (lang: 'en' | 'ur') => {
    setLanguage(lang);
    try {
      localStorage.setItem('mehfilo_lang', lang);
    } catch {}
  };

  const addItem = async (newItemData: Partial<MarketplaceItem>) => {
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItemData),
      });
      const data = await res.json();
      if (data.success && data.listing) {
        setItems((prev) => [data.listing, ...prev]);
      }
    } catch (err) {
      console.error('Failed to add listing to db:', err);
    }
  };

  const updateItem = async (id: string, updates: Partial<MarketplaceItem>) => {
    try {
      const res = await fetch(`/api/listings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (data.success && data.listing) {
        setItems((prev) => prev.map((item) => (item.id === id ? data.listing : item)));
      }
    } catch (err) {
      console.error('Failed to update listing in db:', err);
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const res = await fetch(`/api/listings/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete listing from db:', err);
    }
  };

  const addBooking = async (bookingData: Partial<Booking>): Promise<string> => {
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData),
      });
      const data = await res.json();
      if (data.success && data.booking) {
        setBookings((prev) => [data.booking, ...prev]);
        refreshInvoices();
        return data.booking.id;
      }
      throw new Error(data.error || 'Failed to create booking');
    } catch (err: any) {
      console.error('Failed to create booking in db:', err);
      throw err;
    }
  };

  const updateBookingStatus = async (id: string, status: BookingStatus, extra?: any) => {
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...extra }),
      });
      const data = await res.json();
      if (data.success && data.booking) {
        setBookings((prev) => prev.map((b) => (b.id === id ? data.booking : b)));
        refreshInvoices();
      }
    } catch (err) {
      console.error('Failed to update booking status in db:', err);
    }
  };

  const respondQuotation = async (id: string, quotationAmount: number, notes?: string) => {
    await updateBookingStatus(id, 'vendor_responded', {
      quotationAmount,
      quotationNotes: notes,
    });
  };

  const acceptQuotation = async (id: string, paymentMethod = 'JazzCash') => {
    const booking = bookings.find((b) => b.id === id);
    const amount = booking?.quotationAmount || booking?.totalAmount || 0;
    const advanceRequired = Math.round(amount * 0.3);

    await updateBookingStatus(id, 'confirmed', {
      advanceRequired,
      paidAmount: 0,
      paymentMethod,
      paymentStatus: 'unpaid',
    });
  };

  const declineBooking = async (id: string, reason?: string) => {
    await updateBookingStatus(id, 'declined', { notes: reason });
  };

  const completeBooking = async (id: string) => {
    await updateBookingStatus(id, 'completed');
  };

  const recordPayment = async (data: any) => {
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'record_payment', ...data }),
      });
      const resData = await res.json();
      if (resData.success) {
        refreshBookings();
        refreshOrders();
        refreshInvoices();
        return resData;
      }
      throw new Error(resData.error || 'Failed to record payment');
    } catch (err: any) {
      console.error('Payment record error:', err);
      throw err;
    }
  };

  const verifyPayment = async (paymentId: string, status: 'verified' | 'rejected' = 'verified') => {
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_payment', paymentId, status }),
      });
      const resData = await res.json();
      if (resData.success) {
        refreshBookings();
        refreshOrders();
        refreshInvoices();
        return resData;
      }
      throw new Error(resData.error || 'Failed to verify payment');
    } catch (err: any) {
      console.error('Payment verify error:', err);
      throw err;
    }
  };

  const createPurchase = async (purchaseData: any) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderType: 'purchase', ...purchaseData }),
      });
      const data = await res.json();
      if (data.success) {
        refreshOrders();
        refreshInvoices();
        return data;
      }
      throw new Error(data.error || 'Failed to place purchase order');
    } catch (err) {
      console.error('Purchase error:', err);
      throw err;
    }
  };

  const createRental = async (rentalData: any) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderType: 'rental', ...rentalData }),
      });
      const data = await res.json();
      if (data.success) {
        refreshOrders();
        refreshInvoices();
        return data;
      }
      throw new Error(data.error || 'Failed to place rental order');
    } catch (err) {
      console.error('Rental error:', err);
      throw err;
    }
  };

  const generateBookingInvoice = async (bookingId: string) => {
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      });
      const data = await res.json();
      if (data.success) {
        refreshInvoices();
        return data;
      }
      throw new Error(data.error || 'Failed to generate invoice');
    } catch (err) {
      console.error('Invoice error:', err);
      throw err;
    }
  };

  const addGuest = (guestData: Omit<Guest, 'id'>) => {
    const newGuest: Guest = {
      ...guestData,
      id: `gst-${Date.now()}`,
    };
    setGuests((prev) => [newGuest, ...prev]);
  };

  const updateGuestRSVP = (id: string, status: Guest['rsvpStatus']) => {
    setGuests((prev) =>
      prev.map((g) => (g.id === id ? { ...g, rsvpStatus: status } : g))
    );
  };

  const removeGuest = (id: string) => {
    setGuests((prev) => prev.filter((g) => g.id !== id));
  };

  const addChecklistTask = (taskData: Omit<ChecklistItem, 'id'>) => {
    const newTask: ChecklistItem = {
      ...taskData,
      id: `task-${Date.now()}`,
      completed: false,
    };
    setChecklist((prev) => [newTask, ...prev]);
  };

  const toggleChecklistTask = (id: string) => {
    setChecklist((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const addProject = async (projData: Omit<EventProject, 'id'>) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projData),
      });
      const data = await res.json();
      if (data.success && data.project) {
        setProjects((prev) => [data.project, ...prev]);
        setActiveProjectId(data.project.id);
        return;
      }
    } catch {}

    const localProj: EventProject = {
      ...projData,
      id: `proj-${Date.now().toString().slice(-4)}`,
    };
    setProjects((prev) => [localProj, ...prev]);
    setActiveProjectId(localProj.id);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isLoadingAuth,
        logout,
        switchUserRole,
        city,
        setCity: handleSetCity,
        language,
        setLanguage: handleSetLanguage,
        items,
        addItem,
        updateItem,
        deleteItem,
        bookings,
        refreshBookings,
        addBooking,
        updateBookingStatus,
        respondQuotation,
        acceptQuotation,
        declineBooking,
        completeBooking,
        purchases,
        rentals,
        invoices,
        refreshOrders,
        refreshInvoices,
        createPurchase,
        createRental,
        generateBookingInvoice,
        recordPayment,
        verifyPayment,
        guests,
        addGuest,
        updateGuestRSVP,
        removeGuest,
        checklist,
        addChecklistTask,
        toggleChecklistTask,
        savedPlan,
        setSavedPlan,
        projects,
        addProject,
        activeProjectId,
        setActiveProjectId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
