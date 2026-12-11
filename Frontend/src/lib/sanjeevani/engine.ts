// Client-side mirror of MatchingEngine, CompatibilityCalculator and GeoLocationService.
import type { BloodGroup, Donor, EngineConfig, HlaProfile, Hospital, MatchResult, Organ, Recipient } from "./types";

const ABO = (g: BloodGroup) => g.split("_")[0] as "A" | "B" | "AB" | "O";
const RH = (g: BloodGroup) => g.endsWith("POS");

/** ABO + Rh compatibility. O− donates to all; AB+ receives from all. */
export function isBloodCompatible(donor: BloodGroup, recipient: BloodGroup): boolean {
  const d = ABO(donor);
  const r = ABO(recipient);
  const aboOk = d === "O" || r === "AB" || d === r;
  const rhOk = !RH(donor) || RH(recipient);
  return aboOk && rhOk;
}

/** Share of matching HLA-A, HLA-B, HLA-DR alleles (0–1, out of 6). */
export function hlaMatchScore(donor: HlaProfile, recipient: HlaProfile): number {
  let matches = 0;
  for (const locus of ["a", "b", "dr"] as const) {
    const pool = [...recipient[locus]];
    for (const allele of donor[locus]) {
      const i = pool.indexOf(allele);
      if (i >= 0) {
        matches++;
        pool.splice(i, 1);
      }
    }
  }
  return matches / 6;
}

/** Haversine great-circle distance in km (R = 6371 km). */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lon2 - lon1);
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLambda / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function organExpiresAt(organ: Organ): number {
  return organ.extractionTimestamp + organ.maxTtlHours * 3_600_000;
}

export function isOrganViable(organ: Organ, now: number): boolean {
  return organ.status === "AVAILABLE" && now < organExpiresAt(organ);
}

/** Rough ground/air transit estimate used on the surgeon dossier. */
export function transitMinutes(distanceKm: number): number {
  if (distanceKm < 250) return Math.round((distanceKm / 55) * 60 + 20); // green corridor road
  return Math.round((distanceKm / 600) * 60 + 90); // air ambulance incl. ground handling
}

const MAX_WAIT_DAYS = 1095;

export interface RankInput {
  organ: Organ;
  donor: Donor;
  recipients: Recipient[];
  hospitals: Hospital[];
  config: EngineConfig;
  now: number;
}

/** Hard filters then composite score: HLA + urgency + wait + proximity, weighted by config. */
export function rankCandidates({ organ, donor, recipients, hospitals, config, now }: RankInput): Omit<MatchResult, "id">[] {
  if (!isOrganViable(organ, now)) return [];
  const origin = hospitals.find((h) => h.id === donor.hospitalId);
  if (!origin) return [];

  const totalW = config.urgencyWeight + config.hlaWeight + config.waitWeight + config.proximityWeight || 1;

  const scored = recipients
    .filter((r) => r.isActive && r.organNeeded === organ.organType && isBloodCompatible(donor.bloodGroup, r.bloodGroup))
    .map((r) => {
      const dest = hospitals.find((h) => h.id === r.hospitalId);
      if (!dest || !dest.isActive) return null;
      const distanceKm = haversineKm(origin.latitude, origin.longitude, dest.latitude, dest.longitude);
      if (distanceKm > config.maxDistanceKm) return null;
      const hla = hlaMatchScore(donor.hlaProfile, r.hlaProfile);
      const urgency = Math.min(Math.max((r.urgencyScore - 6) / 34, 0), 1);
      const waitDays = (now - r.listedAt) / 86_400_000;
      const wait = Math.min(Math.max(waitDays / MAX_WAIT_DAYS, 0), 1);
      const proximity = 1 - Math.min(distanceKm / config.maxDistanceKm, 1);
      const breakdown = {
        hla: (config.hlaWeight / totalW) * hla * 100,
        urgency: (config.urgencyWeight / totalW) * urgency * 100,
        wait: (config.waitWeight / totalW) * wait * 100,
        proximity: (config.proximityWeight / totalW) * proximity * 100,
      };
      const matchScore = breakdown.hla + breakdown.urgency + breakdown.wait + breakdown.proximity;
      return { recipientId: r.id, hlaScore: hla, distanceKm, breakdown, matchScore };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.matchScore - a.matchScore);

  return scored.map((s, i) => ({
    organId: organ.id,
    recipientId: s.recipientId,
    rank: i + 1,
    matchScore: Math.round(s.matchScore * 10) / 10,
    hlaScore: s.hlaScore,
    distanceKm: Math.round(s.distanceKm),
    breakdown: s.breakdown,
    status: "QUEUED" as const,
  }));
}
