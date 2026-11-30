'use client';

import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { initialPlatformSettings } from '@/lib/adminData';
import { useAdminAuth } from '@/context/AdminAuthContext';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const { admin, isLoading: adminAuthLoading, logoutAdmin } = useAdminAuth();
  const adminUser = admin
    ? {
        id: 'environment-super-admin',
        name: admin.name,
        email: admin.email,
        role: 'super_admin',
        department: 'Platform Administration',
        permissions: ['ALL_ACCESS'],
      }
    : null;
  const isAuthenticated = Boolean(admin);
  const [loadedAdminEmail, setLoadedAdminEmail] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(initialPlatformSettings);

  const applyAdminPayload = useCallback((data, email) => {
    setCustomers(data.customers || []);
    setFarmers(data.farmers || []);
    setProducts(data.products || []);
    setCategories(data.categories || []);
    setOrders(data.orders || []);
    setPayments(data.payments || []);
    setReviews(data.reviews || []);
    setNotifications(data.notifications || []);
    setAuditLogs(data.auditLogs || []);
    if (data.settings) {
      setSettings((prev) => ({ ...prev, ...data.settings }));
    }
    if (email) setLoadedAdminEmail(email);
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!admin) return;
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/admin/data', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to load administrator data.');
      applyAdminPayload(data, admin.email);
    } catch (e) {
      console.error('Admin database load error:', e);
    } finally {
      setLoadedAdminEmail(admin.email);
      setIsRefreshing(false);
    }
  }, [admin, applyAdminPayload]);

  useEffect(() => {
    if (!admin) return;
    let cancelled = false;

    queueMicrotask(async () => {
      if (cancelled) return;
      try {
        const response = await fetch('/api/admin/data', { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load administrator data.');
        if (!cancelled) applyAdminPayload(data, admin.email);
      } catch (e) {
        console.error('Admin database load error:', e);
        if (!cancelled) setLoadedAdminEmail(admin.email);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [admin, applyAdminPayload]);

  const runAdminAction = useCallback(
    async (type, payload) => {
      try {
        const res = await fetch('/api/admin/actions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, payload }),
        });
        const data = await res.json();
        if (!res.ok) {
          console.error(`Admin action ${type} failed:`, data.message);
          return false;
        }
        await refreshAdminData();
        return true;
      } catch (error) {
        console.error(`Admin action ${type} error:`, error);
        return false;
      }
    },
    [refreshAdminData]
  );

  // ==================== CUSTOMER ACTIONS ====================
  const toggleSuspendCustomer = (customerId, reason = 'Administrative action') => {
    runAdminAction('TOGGLE_SUSPEND_CUSTOMER', { customerId, reason });
  };

  const updateCustomerNotes = (customerId, address) => {
    runAdminAction('UPDATE_CUSTOMER_ADDRESS', { customerId, address });
  };

  // ==================== FARMER ACTIONS ====================
  const approveFarmer = (farmerId) => {
    runAdminAction('APPROVE_FARMER', { farmerId });
  };

  const rejectFarmer = (farmerId, reason = 'Document verification failed') => {
    runAdminAction('REJECT_FARMER', { farmerId, reason });
  };

  const toggleSuspendFarmer = (farmerId, reason = 'Compliance check required') => {
    runAdminAction('TOGGLE_SUSPEND_FARMER', { farmerId, reason });
  };

  // ==================== PRODUCT ACTIONS ====================
  const approveProduct = (productId) => {
    runAdminAction('APPROVE_PRODUCT', { productId });
  };

  const rejectProduct = (productId, reason = 'Quality check failed') => {
    runAdminAction('REJECT_PRODUCT', { productId, reason });
  };

  const updateProductDetails = (productId, updates) => {
    runAdminAction('UPDATE_PRODUCT', { productId, ...updates });
  };

  const deleteProduct = (productId) => {
    runAdminAction('DELETE_PRODUCT', { productId });
  };

  // ==================== CATEGORY ACTIONS ====================
  const addCategory = (categoryData) => {
    runAdminAction('ADD_CATEGORY', categoryData);
  };

  const updateCategory = (categoryId, updates) => {
    const existing = categories.find((c) => c.id === categoryId);
    runAdminAction('UPDATE_CATEGORY', {
      categoryId,
      previousName: existing?.name || '',
      ...updates,
    });
  };

  const deleteCategory = (categoryId) => {
    const existing = categories.find((c) => c.id === categoryId);
    runAdminAction('DELETE_CATEGORY', { categoryId, name: existing?.name || '' });
  };

  // ==================== ORDER ACTIONS ====================
  const updateOrderStatus = (orderId, newStatus) => {
    runAdminAction('UPDATE_ORDER_STATUS', { orderId, newStatus });
  };

  const resolveOrderComplaint = (orderId, resolutionNotes) => {
    runAdminAction('RESOLVE_ORDER_COMPLAINT', { orderId, resolutionNotes });
  };

  // ==================== PAYMENT & PAYOUT ACTIONS ====================
  const resolveOrderIdFromPayment = (paymentIdOrOrderId) => {
    const match = payments.find((p) => p.id === paymentIdOrOrderId || p.orderId === paymentIdOrOrderId);
    return match ? match.orderId : paymentIdOrOrderId;
  };

  const processRefund = (paymentId) => {
    const orderId = resolveOrderIdFromPayment(paymentId);
    runAdminAction('PROCESS_REFUND', { orderId });
  };

  const releaseFarmerPayout = (paymentId) => {
    const orderId = resolveOrderIdFromPayment(paymentId);
    runAdminAction('RELEASE_PAYOUT', { orderId });
  };

  const holdFarmerPayout = (paymentId, reason) => {
    const orderId = resolveOrderIdFromPayment(paymentId);
    runAdminAction('HOLD_PAYOUT', { orderId, reason });
  };

  // ==================== REVIEW MODERATION ====================
  const moderateReview = (reviewId, newStatus) => {
    runAdminAction('MODERATE_REVIEW', { reviewId, newStatus });
  };

  const deleteReview = (reviewId) => {
    runAdminAction('DELETE_REVIEW', { reviewId });
  };

  // ==================== NOTIFICATIONS ====================
  const broadcastNotification = ({ title, message, target, type }) => {
    runAdminAction('BROADCAST_NOTIFICATION', { title, message, target, type });
  };

  const deleteNotification = (notificationId) => {
    runAdminAction('DELETE_NOTIFICATION', { notificationId });
  };

  // ==================== SETTINGS ====================
  const updateSettings = (newSettings) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    runAdminAction('UPDATE_SETTINGS', newSettings);
  };

  // Computed summary metrics
  const pendingApprovalsCount = useMemo(() => {
    const pendingFarmers = farmers.filter((f) => f.status === 'Pending').length;
    const pendingProducts = products.filter((p) => p.status === 'Pending').length;
    return pendingFarmers + pendingProducts;
  }, [farmers, products]);

  const totalRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status === 'Completed')
      .reduce((sum, p) => sum + Number(p.grossAmount || 0), 0);
  }, [payments]);

  const platformEarnings = useMemo(() => {
    return payments
      .filter((p) => p.status === 'Completed')
      .reduce((sum, p) => sum + Number(p.platformFee || 0), 0);
  }, [payments]);

  const openComplaintsCount = useMemo(() => {
    return orders.filter((o) => o.complaintStatus === 'Open').length;
  }, [orders]);

  const flaggedReviewsCount = useMemo(() => {
    return reviews.filter((r) => r.status === 'Flagged').length;
  }, [reviews]);

  return (
    <AdminContext.Provider
      value={{
        adminUser,
        isAuthenticated,
        logoutAdmin,
        refreshAdminData,
        isRefreshing,
        isLoaded: !adminAuthLoading && (!admin || loadedAdminEmail === admin.email),
        customers,
        toggleSuspendCustomer,
        updateCustomerNotes,
        farmers,
        approveFarmer,
        rejectFarmer,
        toggleSuspendFarmer,
        products,
        approveProduct,
        rejectProduct,
        updateProductDetails,
        deleteProduct,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        orders,
        updateOrderStatus,
        resolveOrderComplaint,
        payments,
        processRefund,
        releaseFarmerPayout,
        holdFarmerPayout,
        reviews,
        moderateReview,
        deleteReview,
        notifications,
        broadcastNotification,
        deleteNotification,
        auditLogs,
        settings,
        updateSettings,
        pendingApprovalsCount,
        totalRevenue,
        platformEarnings,
        openComplaintsCount,
        flaggedReviewsCount,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
}
