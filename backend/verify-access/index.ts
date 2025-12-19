import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

/**
 * Haversine distance calculation
 */
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Parse request body
    const body = await req.json();
    const { latitude, longitude, user_ip } = body;

    console.log(`[verify-access] Request - Lat: ${latitude}, Lon: ${longitude}, IP: ${user_ip}`);

    // Connect to Supabase
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch access control config
    const { data: config, error: configError } = await supabaseAdmin
      .from('access_control_config')
      .select('*')
      .single();

    if (configError || !config) {
      console.error('[verify-access] Config error:', configError);
      return new Response(
        JSON.stringify({
          allowed: false,
          method: 'denied',
          reason: 'Could not fetch access configuration'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log('[verify-access] Config loaded:', config);

    // PRIMARY: Check geofence (Haversine distance) if GPS available
    if (latitude !== null && longitude !== null) {
      const distance = calculateHaversineDistance(
        latitude,
        longitude,
        config.office_latitude,
        config.office_longitude
      );

      console.log(`[verify-access] Distance: ${distance.toFixed(0)}m, Radius: ${config.geofence_radius_meters}m`);

      if (distance <= config.geofence_radius_meters) {
        console.log('[verify-access] ✓ APPROVED - Within geofence');
        return new Response(
          JSON.stringify({
            allowed: true,
            method: 'geofence',
            reason: `Backend verified - ${distance.toFixed(0)}m from office`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
        );
      }
      console.log('[verify-access] GPS available but outside geofence, checking IP fallback...');
    } else {
      console.log('[verify-access] GPS not available, attempting IP whitelist fallback...');
    }

    // FALLBACK: Check IP whitelist (works with or without GPS)
    const allowedIps = config.allowed_ips || [];
    console.log('[verify-access] Checking IP whitelist:', allowedIps, 'User IP:', user_ip);

    if (user_ip && allowedIps.includes(user_ip)) {
      console.log('[verify-access] ✓ APPROVED - IP whitelisted');
      return new Response(
        JSON.stringify({
          allowed: true,
          method: 'ip',
          reason: `Backend verified - IP whitelisted (${user_ip})`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Access denied - neither geofence nor IP matched
    const gpsAvailable = latitude !== null && longitude !== null;
    const ipWhitelisted = user_ip && allowedIps.includes(user_ip);
    let reason = '';

    if (gpsAvailable && !ipWhitelisted) {
      // GPS is good, but IP failed
    // Access denied - neither geofence nor IP matched
    let reason = 'Backend verification failed';
    if (latitude !== null && longitude !== null) {
      const distance = calculateHaversineDistance(
        latitude,
        longitude,
        config.office_latitude,
        config.office_longitude
      );
      reason += ` - ${distance.toFixed(0)}m from office`;
    } else {
      reason += ' - GPS not available';
    }
    if (!user_ip || !allowedIps.includes(user_ip)) {
      reason += ', IP not whitelisted';
    }

    console.log('[verify-access] ✗ DENIED - ' + reason);
    return new Response(
      JSON.stringify({
        allowed: false,
        method: 'denied',
        reason: reason
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('[verify-access] Error:', error);
    return new Response(
      JSON.stringify({
        allowed: false,
        method: 'denied',
        reason: `Backend error: ${error.message}`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  }
});
