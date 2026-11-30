export const excludeField = [
  "searchTerm",
  "search",
  "sort",
  "limit",
  "page",
  "fields",
  "lat",
  "lng",
  "radiusKm",
];

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
] as const;

export type TBloodGroup = (typeof BLOOD_GROUPS)[number];
