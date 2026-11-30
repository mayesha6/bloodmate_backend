import { envVars } from "../config/env";

const EARTH_RADIUS_KM = 6371;

const toRadians = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Computes great-circle distance in kilometers between two [lat, lng] points.
 */
export const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
};

/**
 * Checks whether a donor is eligible to donate based on cooldown days since last donation.
 */
export const getDonationEligibility = (lastDonatedAt?: Date | string | null) => {
  if (!lastDonatedAt) {
    return { isEligible: true, daysSinceLastDonation: null };
  }
  const diffMs = Date.now() - new Date(lastDonatedAt).getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  return {
    isEligible: days >= envVars.DONATION_COOLDOWN_DAYS,
    daysSinceLastDonation: days,
  };
};

/**
 * Coarsens coordinates to ~1km precision when a donor opts for neighborhood-only privacy.
 */
export const applyLocationPrivacy = (
  coordinates: [number, number] | undefined,
  showNeighborhoodOnly: boolean
): [number, number] | undefined => {
  if (!coordinates || coordinates.length !== 2) return undefined;
  if (!showNeighborhoodOnly) return coordinates;
  return [
    Number(coordinates[0].toFixed(2)),
    Number(coordinates[1].toFixed(2)),
  ];
};
