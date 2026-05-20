/**
 * Geofence helper — great-circle distance via the haversine formula.
 *
 * Classrooms may optionally carry latitude/longitude/radiusMeters. When all
 * three are set, student submissions within `radiusMeters` of the classroom
 * centroid are considered in-room for presence scoring. Outside the radius the
 * submission is not rejected (indoor GPS drifts — we soft-flag instead).
 */

const EARTH_RADIUS_M = 6_371_000;

export interface GeofenceConfig {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number | null;
}

export interface GeofenceInput {
  classroom: GeofenceConfig;
  studentLat?: number;
  studentLon?: number;
}

export interface GeofenceResult {
  /** True when geofence not configured OR the student is inside the radius. */
  valid: boolean;
  /** Distance to classroom centroid in meters; null when geofence disabled or coords missing. */
  distanceMeters: number | null;
  /** True when the classroom has a geofence configured. */
  enforced: boolean;
}

export function evaluateGeofence({ classroom, studentLat, studentLon }: GeofenceInput): GeofenceResult {
  const enforced =
    classroom.latitude != null &&
    classroom.longitude != null &&
    classroom.radiusMeters != null &&
    classroom.radiusMeters > 0;

  if (!enforced) return { valid: true, distanceMeters: null, enforced: false };

  if (studentLat == null || studentLon == null) {
    // Geofence on but student didn't send coords → treat as miss.
    return { valid: false, distanceMeters: null, enforced: true };
  }

  const distance = haversineMeters(
    classroom.latitude!,
    classroom.longitude!,
    studentLat,
    studentLon,
  );
  return {
    valid: distance <= classroom.radiusMeters!,
    distanceMeters: Math.round(distance),
    enforced: true,
  };
}

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}
