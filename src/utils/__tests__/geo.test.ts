import { CHECK_IN_RADIUS_METERS, haversineDistanceMeters, isWithinCheckInRadius } from '@/utils/geo';

const ROOM = { lat: 8.4542, lng: 124.6319 };

describe('haversineDistanceMeters', () => {
  it('returns zero for the same point', () => {
    expect(haversineDistanceMeters(ROOM.lat, ROOM.lng, ROOM.lat, ROOM.lng)).toBeCloseTo(0);
  });

  it('measures a short distance accurately', () => {
    // About 111 meters north (0.001 degree of latitude).
    const distance = haversineDistanceMeters(ROOM.lat, ROOM.lng, ROOM.lat + 0.001, ROOM.lng);
    expect(distance).toBeGreaterThan(100);
    expect(distance).toBeLessThan(120);
  });
});

describe('isWithinCheckInRadius', () => {
  it('allows a point inside 200 meters', () => {
    expect(isWithinCheckInRadius(ROOM.lat + 0.0005, ROOM.lng, ROOM.lat, ROOM.lng)).toBe(true);
  });

  it('rejects a point outside 200 meters', () => {
    expect(isWithinCheckInRadius(ROOM.lat + 0.01, ROOM.lng, ROOM.lat, ROOM.lng)).toBe(false);
  });

  it('uses a 200 meter radius', () => {
    expect(CHECK_IN_RADIUS_METERS).toBe(200);
  });
});
