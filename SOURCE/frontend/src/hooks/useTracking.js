import { useState, useEffect, useCallback, useRef } from 'react';
import apiService from '../services/api';
import { useAuth } from '../context/AuthContext';

const useTracking = () => {
  const { user } = useAuth();
  
  // Generic track function
  const trackEvent = useCallback(async (eventType, data = {}) => {
    try {
      // Don't track if no data (unless it's just a page view with no product)
      if (!eventType) return;

      const payload = {
        userId: user?._id || null, // Can be null for guests
        eventType,
        timestamp: new Date(),
        ...data
      };

      // Use sendBeacon for more reliable tracking on unload/navigation if available
      // Otherwise fallback to axios/fetch
      // Note: sendBeacon doesn't support custom headers easily for auth, so we stick to apiService for now
      // or we can use a public endpoint if we want to use sendBeacon.
      // For this implementation, we'll use apiService which handles auth headers.
      
      await apiService.post('/recommendations/track', payload);
    } catch (error) {
      // Fail silently for tracking errors to not disrupt user experience
      console.warn('Tracking error:', error.message);
    }
  }, [user]);

  // Hook for page view tracking (View, Time Spent, Scroll Depth)
  const usePageTracking = (product, extraMetadata = {}) => {
    const startTimeRef = useRef(Date.now());
    const maxScrollRef = useRef(0);
    const trackedViewRef = useRef(false);

    useEffect(() => {
      // 1. Track View (Immediate)
      if (product && !trackedViewRef.current) {
        trackEvent('view', {
          productId: product._id || product.id,
          metadata: {
            category: product.category,
            price: product.price,
            ...extraMetadata
          }
        });
        trackedViewRef.current = true;
      }

      // Reset timers/scroll on product change
      startTimeRef.current = Date.now();
      maxScrollRef.current = 0;

      // 2. Scroll Tracking
      const handleScroll = () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrollPercent = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;
        
        if (scrollPercent > maxScrollRef.current) {
          maxScrollRef.current = scrollPercent;
        }
      };

      window.addEventListener('scroll', handleScroll, { passive: true });

      // 3. Cleanup: Track Time Spent & Max Scroll on Unmount/Change
      return () => {
        window.removeEventListener('scroll', handleScroll);
        
        const timeSpent = (Date.now() - startTimeRef.current) / 1000; // seconds
        
        // Only track if significant interaction (> 1 sec)
        if (timeSpent > 1) {
          trackEvent('scroll', {
             productId: product?._id || product?.id,
             metadata: {
               timeSpent,
               scrollDepth: maxScrollRef.current,
               category: product?.category
             }
          });
        }
      };
    }, [product, trackEvent]); // Re-run if product changes
  };

  return { trackEvent, usePageTracking };
};

export default useTracking;
