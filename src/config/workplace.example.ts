/**
 * Where staff must be to clock in or out.
 * Example only. Copy to workplace.ts (ignored by git) and set the real location.
 */
export const workplace = {
  name: 'Demo workplace',
  latitude: 51.5074,
  longitude: -0.1278,
  /** How close staff must be, in metres. */
  radiusMetres: 100,
  /** Finished shift times are rounded to the nearest this many minutes. */
  roundToMinutes: 15,
};
