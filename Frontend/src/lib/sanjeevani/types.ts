// Mirrors the Spring Boot enums/entities in saarthi-backend (constants/ and entity/).
export type Role = "ROLE_ADMIN" | "ROLE_COORDINATOR" | "ROLE_SURGEON" | "ROLE_CENTRAL_ADMIN";
export type BloodGroup = "A_POS" | "A_NEG" | "B_POS" | "B_NEG" | "AB_POS" | "AB_NEG" | "O_POS" | "O_NEG";
export type OrganType = "KIDNEY" | "LIVER" | "HEART" | "LUNGS" | "PANCREAS";
export type OrganStatus = "AVAILABLE" | "ALLOCATED" | "TRANSPLANTED" | "EXPIRED";
export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED_TIMED_OUT";
export type RejectionReason = "CLINICAL_INSTABILITY" | "LOGISTICAL_FAILURE" | "ORGAN_QUALITY";

export interface HlaProfile {
  a: [string, string];
  b: [string, string];
  dr: [string, string];
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  licenseNo: string;
  latitude: number;
  longitude: number;
  contact: string;
  isActive: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  hospitalId: string | null;
  isActive: boolean;
}

export interface Donor {
  id: string;
  donorRefCode: string;
  hospitalId: string;
  age: number;
  bloodGroup: BloodGroup;
  hlaProfile: HlaProfile;
  serologyCleared: { hiv: boolean; hbv: boolean; hcv: boolean };
  createdAt: number;
}

export interface Organ {
  id: string;
  donorId: string;
  organType: OrganType;
  extractionTimestamp: number;
  maxTtlHours: number;
  status: OrganStatus;
}

export interface Recipient {
  id: string;
  hospitalId: string;
  anonymizedCode: string;
  age: number;
  bloodGroup: BloodGroup;
  hlaProfile: HlaProfile;
  organNeeded: OrganType;
  urgencyScore: number; // MELD-style 6–40
  listedAt: number;
  isActive: boolean;
}

export interface MatchResult {
  id: string;
  organId: string;
  recipientId: string;
  rank: number;
  matchScore: number; // 0–100
  hlaScore: number; // 0–1
  distanceKm: number;
  breakdown: { hla: number; urgency: number; wait: number; proximity: number };
  status: "QUEUED" | OfferStatus;
}

export interface OrganOffer {
  id: string;
  matchResultId: string;
  organId: string;
  recipientId: string;
  hospitalId: string;
  dispatchedAt: number;
  expiresAt: number;
  status: OfferStatus;
  rejectionReason?: RejectionReason;
}

export interface AuditLog {
  id: string;
  eventType: string;
  entityName: string;
  entityId: string;
  performedBy: string;
  role: Role | "SYSTEM";
  timestamp: number;
  details: string;
  ip: string;
  status: "SUCCESS" | "FAILURE" | "WARNING";
}

export interface EngineConfig {
  urgencyWeight: number;
  hlaWeight: number;
  waitWeight: number;
  proximityWeight: number;
  offerWindowMinutes: number;
  maxDistanceKm: number;
}
