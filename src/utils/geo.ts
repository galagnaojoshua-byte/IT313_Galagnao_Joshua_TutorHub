/** Maximum distance in meters between the student and the room for check-in. */
export const CHECK_IN_RADIUS_METERS = 200;

/** Great-circle distance in meters between two coordinates. */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const earthRadius = 6371000;
  const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
}

/** True when the student is close enough to the room to check in. */
export function isWithinCheckInRadius(
  studentLat: number,
  studentLon: number,
  roomLat: number,
  roomLon: number,
): boolean {
  return (
    haversineDistanceMeters(studentLat, studentLon, roomLat, roomLon) <=
    CHECK_IN_RADIUS_METERS
  );
}
