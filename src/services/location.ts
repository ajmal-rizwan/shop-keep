import Geolocation from '@react-native-community/geolocation';
import { workplace } from '../config/workplace';

export type Coordinates = { latitude: number; longitude: number };
type Position = Coordinates & { accuracy: number };

/** An error whose message is safe to show to the user. */
export class LocationError extends Error {}

const EARTH_RADIUS_METRES = 6371000;
const PERMISSION_DENIED = 1;

/** Straight-line distance between two points (haversine). */
export function distanceInMetres(a: Coordinates, b: Coordinates): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.min(1, Math.sqrt(h)));
}

function formatDistance(metres: number): string {
  return metres < 1000
    ? `${Math.round(metres)} m`
    : `${(metres / 1000).toFixed(1)} km`;
}

function getPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      error =>
        reject(
          new LocationError(
            error.code === PERMISSION_DENIED
              ? 'Location access is off. Allow it in your phone settings to clock in or out.'
              : "We couldn't find your location. Check that location is on and try again.",
          ),
        ),
      // maximumAge 0: never accept an old position from before they left.
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

/** Resolves if the user is at the workplace, otherwise throws LocationError. */
export async function assertAtWorkplace(): Promise<void> {
  const position = await getPosition();

  if (position.accuracy > workplace.radiusMetres) {
    throw new LocationError(
      'Your location is not precise enough. Turn on precise location, or move near a window, and try again.',
    );
  }

  const distance = distanceInMetres(position, workplace);
  if (distance > workplace.radiusMetres) {
    throw new LocationError(
      `You're ${formatDistance(distance)} from ${
        workplace.name
      }. You need to be within ${workplace.radiusMetres} m.`,
    );
  }
}
