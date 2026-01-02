'use client';

/**
 * BACKEND-ONLY ACCESS VERIFICATION
 * 
 * Frontend responsibility: ONLY collect data
 * - GPS coordinates
 * - User IP address
 * 
 * Backend (Supabase Edge Function) does ALL calculations:
 * - Fetch config from database
 * - Calculate Haversine distance
 * - Check geofence
 * - Check IP whitelist
 * - Authenticate user
 * - Audit logging
 * 
 * Single source of truth: Backend
 */

import { useState, useCallback } from 'react';

// Types
export interface AccessVerification {
  allowed: boolean;
  method: 'geofence' | 'ip' | 'denied' | 'data_collected';
  reason: string;
  // Include collected data so callers don't need to re-fetch
  gpsLocation?: { latitude: number; longitude: number; accuracy: number } | null;
  userIp?: string | null;
}

/**
 * Get GPS location from device
 */
async function getGpsLocation(timeoutMs: number = 8000): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.log('[Location] Geolocation not available');
      resolve(null);
      return;
    }

    const timeoutId = setTimeout(() => {
      console.log('[Location] GPS timeout');
      resolve(null);
    }, timeoutMs);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId);
        const { latitude, longitude, accuracy } = position.coords;
        console.log(`[Location] GPS obtained: ${latitude.toFixed(6)}, ${longitude.toFixed(6)} (±${accuracy.toFixed(0)}m)`);
        resolve({ latitude, longitude, accuracy });
      },
      (error) => {
        clearTimeout(timeoutId);
        console.log(`[Location] GPS error: ${error.message}`);
        resolve(null);
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
    );
  });
}

/**
 * Get user's public IP address
 */
async function getUserIp(): Promise<string | null> {
  try {
    const response = await fetch('https://api.ipify.org?format=json', {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;

    const data = await response.json();
    console.log(`[IP] User IP: ${data.ip}`);
    return data.ip;
  } catch (error) {
    console.log(`[IP] Error fetching IP: ${error}`);
    return null;
  }
}

/**
 * MAIN HOOK: Backend-only verification
 * 
 * Frontend responsibility:
 * 1. Get GPS location
 * 2. Get user IP
 * 3. Send to backend
 * 
 * Backend responsibility:
 * 1. Verify user is authentic
 * 2. Check geofence
 * 3. Check IP whitelist
 * 4. Return allow/deny
 */
export function useLocationAccess() {
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('');

  const verifyAccess = useCallback(async (): Promise<AccessVerification> => {
    setIsLoading(true);
    setCurrentStep('Collecting location data...');

    try {
      console.log('%c[Access] Starting verification', 'color: blue; font-weight: bold');

      // Fetch GPS and IP in PARALLEL for faster check-in/out
      setCurrentStep('Getting location and network info...');
      const [gpsLocation, userIp] = await Promise.all([
        getGpsLocation(8000),
        getUserIp()
      ]);

      // Log results
      if (!gpsLocation) {
        console.log('[Access] GPS location not available');
      } else {
        console.log(`[Access] GPS: ${gpsLocation.latitude.toFixed(6)}, ${gpsLocation.longitude.toFixed(6)}`);
      }

      if (!userIp) {
        console.log('[Access] IP address not available');
      } else {
        console.log(`[Access] IP: ${userIp}`);
      }

      // Step 3: At login time, there's no user session yet
      // Backend verification requires JWT authentication
      // For login gate: Allow based on having GPS or IP
      // For post-login (dashboard/attendance): Backend will verify with JWT

      if (!gpsLocation && !userIp) {
        console.log('%c[Access] ✗ Access denied - No location data', 'color: red; font-weight: bold');
        return {
          allowed: false,
          method: 'denied',
          reason: 'Could not obtain GPS or IP address',
          gpsLocation: null,
          userIp: null,
        };
      }

      // At login: Allow if we have location data (backend will verify after login)
      console.log('%c[Access] ✓ Location data collected, proceeding', 'color: green; font-weight: bold');
      console.log('[Access] Full verification will happen after authentication');
      return {
        allowed: true,
        method: 'data_collected',
        reason: 'Location data collected - backend verification pending',
        gpsLocation,
        userIp,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error('[Access] Error:', errorMsg);

      return {
        allowed: false,
        method: 'denied',
        reason: `Verification error: ${errorMsg}`,
      };
    } finally {
      setIsLoading(false);
      setCurrentStep('');
    }
  }, []);

  return {
    verifyAccess,
    isLoading,
    currentStep,
  };
}
