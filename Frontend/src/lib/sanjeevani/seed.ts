import { DEFAULT_TTL_HOURS } from "./constants";
import { rankCandidates } from "./engine";
import type {
  AuditLog, BloodGroup, Donor, EngineConfig, HlaProfile, Hospital, MatchResult, Organ, OrganOffer, OrganType, Recipient, User,
} from "./types";

export interface AppState {
  hospitals: Hospital[];
  users: User[];
  donors: Donor[];
  organs: Organ[];
  recipients: Recipient[];
  matches: MatchResult[];
  offers: OrganOffer[];
  audit: AuditLog[];
  config: EngineConfig;
}

export const DEFAULT_CONFIG: EngineConfig = {
  urgencyWeight: 40,
  hlaWeight: 30,
  waitWeight: 15,
  proximityWeight: 15,
  offerWindowMinutes: 30,
  maxDistanceKm: 2500,
};

const H = 3_600_000;
const D = 86_400_000;
const hla = (a: [string, string], b: [string, string], dr: [string, string]): HlaProfile => ({ a, b, dr });

export function createSeed(now: number): AppState {
  const hospitals: Hospital[] = [
    { id: "h-kem", name: "KEM Hospital", city: "Mumbai", licenseNo: "MH-TX-0142", latitude: 19.002, longitude: 72.8422, contact: "+91 22 2410 7000", isActive: true },
    { id: "h-ruby", name: "Ruby Hall Clinic", city: "Pune", licenseNo: "MH-TX-0218", latitude: 18.5332, longitude: 73.8771, contact: "+91 20 6645 5100", isActive: true },
    { id: "h-sassoon", name: "Sassoon General Hospital", city: "Pune", licenseNo: "MH-TX-0077", latitude: 18.528, longitude: 73.871, contact: "+91 20 2612 8000", isActive: true },
    { id: "h-aiims", name: "AIIMS New Delhi", city: "New Delhi", licenseNo: "DL-TX-0001", latitude: 28.5672, longitude: 77.21, contact: "+91 11 2658 8500", isActive: true },
    { id: "h-cmc", name: "CMC Vellore", city: "Vellore", licenseNo: "TN-TX-0033", latitude: 12.9246, longitude: 79.1353, contact: "+91 416 228 1000", isActive: true },
    { id: "h-apollo", name: "Apollo Hospitals Greams Road", city: "Chennai", licenseNo: "TN-TX-0105", latitude: 13.0627, longitude: 80.2516, contact: "+91 44 2829 3333", isActive: true },
    { id: "h-manipal", name: "Manipal Hospital Old Airport Rd", city: "Bengaluru", licenseNo: "KA-TX-0061", latitude: 12.9592, longitude: 77.6489, contact: "+91 80 2502 4444", isActive: true },
    { id: "h-pgimer", name: "PGIMER", city: "Chandigarh", licenseNo: "CH-TX-0009", latitude: 30.7649, longitude: 76.7757, contact: "+91 172 274 6018", isActive: false },
  ];

  const users: User[] = [
    { id: "u-coord", name: "Arjun", email: "arjun@rubyhall.in", role: "ROLE_COORDINATOR", hospitalId: "h-ruby", isActive: true },
    { id: "u-central", name: "Shreyans", email: "shreyans@sanjeevani.gov.in", role: "ROLE_CENTRAL_ADMIN", hospitalId: null, isActive: true },
    { id: "u-surgeon", name: "Vedant", email: "vedant@kem.edu", role: "ROLE_SURGEON", hospitalId: "h-kem", isActive: true },
    { id: "u-admin", name: "Tanay", email: "tanay@sanjeevani.gov.in", role: "ROLE_ADMIN", hospitalId: null, isActive: true },
    { id: "u-coord2", name: "Anita Joseph", email: "anita.joseph@cmcvellore.ac.in", role: "ROLE_COORDINATOR", hospitalId: "h-cmc", isActive: true },
    { id: "u-surgeon2", name: "Dr. Sameer Kulkarni", email: "sameer.k@aiims.edu", role: "ROLE_SURGEON", hospitalId: "h-aiims", isActive: true },
    { id: "u-surgeon3", name: "Dr. Kavya Reddy", email: "kavya.reddy@apollo.in", role: "ROLE_SURGEON", hospitalId: "h-apollo", isActive: true },
    { id: "u-coord3", name: "Harpreet Gill", email: "harpreet.gill@pgimer.edu.in", role: "ROLE_COORDINATOR", hospitalId: "h-pgimer", isActive: false },
  ];

  const donor = (
    id: string, ref: string, hospitalId: string, age: number, bloodGroup: BloodGroup, profile: HlaProfile, createdAgo: number,
  ): Donor => ({ id, donorRefCode: ref, hospitalId, age, bloodGroup, hlaProfile: profile, serologyCleared: { hiv: true, hbv: true, hcv: true }, createdAt: now - createdAgo });

  const donors: Donor[] = [
    donor("d-1", "DNR-7Q4K", "h-ruby", 34, "O_POS", hla(["A2", "A24"], ["B35", "B44"], ["DR4", "DR15"]), 3 * H),
    donor("d-2", "DNR-2M8X", "h-apollo", 51, "A_POS", hla(["A1", "A11"], ["B8", "B51"], ["DR3", "DR7"]), 8 * H),
    donor("d-3", "DNR-9T1C", "h-aiims", 27, "B_POS", hla(["A3", "A33"], ["B7", "B57"], ["DR1", "DR11"]), 2 * H),
    donor("d-4", "DNR-5H6P", "h-manipal", 45, "O_NEG", hla(["A2", "A11"], ["B44", "B51"], ["DR7", "DR15"]), 30 * H),
  ];

  const organ = (id: string, donorId: string, organType: OrganType, extractedAgo: number, status: Organ["status"] = "AVAILABLE"): Organ => ({
    id, donorId, organType, extractionTimestamp: now - extractedAgo, maxTtlHours: DEFAULT_TTL_HOURS[organType], status,
  });

  const organs: Organ[] = [
    organ("o-1", "d-1", "LIVER", 2.5 * H),
    organ("o-2", "d-1", "KIDNEY", 2.5 * H),
    organ("o-3", "d-1", "KIDNEY", 2.5 * H),
    organ("o-4", "d-2", "KIDNEY", 7 * H),
    organ("o-5", "d-2", "HEART", 1.2 * H),
    organ("o-6", "d-3", "LUNGS", 1.5 * H),
    organ("o-7", "d-3", "PANCREAS", 1.5 * H),
    organ("o-8", "d-4", "LIVER", 29 * H, "TRANSPLANTED"),
    organ("o-9", "d-4", "HEART", 29 * H, "EXPIRED"),
  ];

  let rc = 0;
  const recip = (hospitalId: string, organNeeded: OrganType, bloodGroup: BloodGroup, age: number, urgencyScore: number, waitDays: number, profile: HlaProfile): Recipient => {
    rc++;
    return {
      id: `r-${rc}`, hospitalId, organNeeded, bloodGroup, age, urgencyScore, hlaProfile: profile, isActive: true,
      anonymizedCode: `RCP-${(4100 + rc * 37).toString(36).toUpperCase()}`, listedAt: now - waitDays * D,
    };
  };

  const recipients: Recipient[] = [
    // Liver — KEM candidate is the strongest match so the demo surgeon has a live offer.
    recip("h-kem", "LIVER", "O_POS", 46, 37, 410, hla(["A2", "A24"], ["B35", "B7"], ["DR4", "DR1"])),
    recip("h-sassoon", "LIVER", "A_POS", 58, 29, 620, hla(["A1", "A2"], ["B8", "B44"], ["DR3", "DR15"])),
    recip("h-aiims", "LIVER", "B_POS", 39, 33, 180, hla(["A3", "A11"], ["B7", "B51"], ["DR11", "DR4"])),
    recip("h-cmc", "LIVER", "AB_POS", 62, 22, 900, hla(["A24", "A33"], ["B57", "B35"], ["DR7", "DR1"])),
    recip("h-apollo", "LIVER", "O_POS", 51, 26, 300, hla(["A11", "A24"], ["B44", "B51"], ["DR15", "DR3"])),
    // Kidney
    recip("h-ruby", "KIDNEY", "O_POS", 33, 18, 1020, hla(["A2", "A24"], ["B35", "B44"], ["DR4", "DR7"])),
    recip("h-kem", "KIDNEY", "B_POS", 44, 21, 760, hla(["A1", "A3"], ["B8", "B7"], ["DR3", "DR11"])),
    recip("h-sassoon", "KIDNEY", "A_POS", 29, 14, 540, hla(["A2", "A11"], ["B44", "B51"], ["DR15", "DR1"])),
    recip("h-manipal", "KIDNEY", "AB_POS", 55, 24, 380, hla(["A1", "A11"], ["B8", "B51"], ["DR3", "DR7"])),
    recip("h-cmc", "KIDNEY", "A_POS", 47, 19, 820, hla(["A1", "A24"], ["B8", "B57"], ["DR3", "DR4"])),
    recip("h-apollo", "KIDNEY", "O_NEG", 38, 27, 210, hla(["A33", "A3"], ["B57", "B7"], ["DR11", "DR1"])),
    // Heart
    recip("h-apollo", "HEART", "A_POS", 41, 36, 60, hla(["A1", "A2"], ["B8", "B51"], ["DR3", "DR4"])),
    recip("h-manipal", "HEART", "AB_POS", 36, 31, 120, hla(["A11", "A24"], ["B51", "B44"], ["DR7", "DR11"])),
    recip("h-cmc", "HEART", "O_POS", 52, 34, 95, hla(["A3", "A33"], ["B7", "B35"], ["DR1", "DR15"])),
    // Lungs
    recip("h-aiims", "LUNGS", "B_POS", 31, 30, 140, hla(["A3", "A33"], ["B7", "B44"], ["DR1", "DR4"])),
    recip("h-kem", "LUNGS", "AB_NEG", 48, 25, 260, hla(["A1", "A33"], ["B57", "B8"], ["DR11", "DR3"])),
    // Pancreas
    recip("h-aiims", "PANCREAS", "B_POS", 28, 20, 330, hla(["A3", "A2"], ["B7", "B57"], ["DR1", "DR11"])),
    recip("h-manipal", "PANCREAS", "AB_POS", 35, 17, 470, hla(["A33", "A24"], ["B57", "B35"], ["DR11", "DR15"])),
  ];

  const config = { ...DEFAULT_CONFIG };

  // Pre-run the engine for the liver so the command center and surgeon console open populated.
  const liver = organs[0]!;
  const ranked = rankCandidates({ organ: liver, donor: donors[0]!, recipients, hospitals, config, now }).map((m, i) => ({
    ...m, id: `m-seed-${i + 1}`,
  }));
  const offers: OrganOffer[] = [];
  const first = ranked[0];
  if (first) {
    first.status = "PENDING";
    const rec = recipients.find((r) => r.id === first.recipientId)!;
    offers.push({
      id: "of-seed-1", matchResultId: first.id, organId: liver.id, recipientId: rec.id, hospitalId: rec.hospitalId,
      dispatchedAt: now - 6 * 60_000, expiresAt: now + 24 * 60_000, status: "PENDING",
    });
  }

  let ac = 0;
  const log = (minsAgo: number, eventType: string, entityName: string, entityId: string, performedBy: string, role: AuditLog["role"], details: string, status: AuditLog["status"] = "SUCCESS"): AuditLog => ({
    id: `a-seed-${++ac}`, eventType, entityName, entityId, performedBy, role, details, status,
    timestamp: now - minsAgo * 60_000, ip: role === "SYSTEM" ? "10.0.0.1" : `10.12.${(ac * 7) % 255}.${(ac * 31) % 255}`,
  });

  const audit: AuditLog[] = [
    log(6, "OFFER_DISPATCHED", "OrganOffer", "of-seed-1", "shreyans@sanjeevani.gov.in", "ROLE_CENTRAL_ADMIN", "Liver offer sent to KEM Hospital (rank #1)"),
    log(7, "MATCH_EXECUTED", "Organ", "o-1", "shreyans@sanjeevani.gov.in", "ROLE_CENTRAL_ADMIN", `Engine ranked ${ranked.length} candidates in 41 ms`),
    log(9, "USER_LOGIN", "User", "u-central", "shreyans@sanjeevani.gov.in", "ROLE_CENTRAL_ADMIN", "JWT issued"),
    log(45, "DONOR_REGISTERED", "Donor", "d-3", "sameer.k@aiims.edu", "ROLE_COORDINATOR", "DNR-9T1C with 2 organs (Lungs, Pancreas)"),
    log(150, "DONOR_REGISTERED", "Donor", "d-1", "arjun@rubyhall.in", "ROLE_COORDINATOR", "DNR-7Q4K with 3 organs (Liver, Kidney ×2)"),
    log(190, "USER_LOGIN", "User", "u-coord", "arjun@rubyhall.in", "ROLE_COORDINATOR", "JWT issued"),
    log(230, "LOGIN_FAILED", "User", "unknown", "j.doe@unknown.org", "SYSTEM", "Invalid credentials (3rd attempt)", "FAILURE"),
    log(480, "DONOR_REGISTERED", "Donor", "d-2", "kavya.reddy@apollo.in", "ROLE_COORDINATOR", "DNR-2M8X with 2 organs (Kidney, Heart)"),
    log(1320, "ORGAN_EXPIRED", "Organ", "o-9", "scheduler", "SYSTEM", "Heart from DNR-5H6P exceeded 4h cold-ischemia window", "WARNING"),
    log(1500, "OFFER_ACCEPTED", "OrganOffer", "of-old-2", "kavya.reddy@apollo.in", "ROLE_SURGEON", "Liver DNR-5H6P accepted; logistics initiated"),
    log(1560, "OFFER_REJECTED", "OrganOffer", "of-old-1", "sameer.k@aiims.edu", "ROLE_SURGEON", "Reason: LOGISTICAL_FAILURE — cascaded to rank #2", "WARNING"),
    log(2880, "HOSPITAL_DEACTIVATED", "Hospital", "h-pgimer", "tanay@sanjeevani.gov.in", "ROLE_ADMIN", "License renewal pending"),
    log(4320, "CONFIG_UPDATED", "EngineConfig", "global", "tanay@sanjeevani.gov.in", "ROLE_ADMIN", "Offer window set to 30 min"),
  ];

  return { hospitals, users, donors, organs, recipients, matches: ranked, offers, audit, config };
}
