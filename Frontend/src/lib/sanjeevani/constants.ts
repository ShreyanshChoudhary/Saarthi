import type { BloodGroup, OrganType, RejectionReason, Role } from "./types";

export const BLOOD_GROUPS: BloodGroup[] = ["O_NEG", "O_POS", "A_NEG", "A_POS", "B_NEG", "B_POS", "AB_NEG", "AB_POS"];
export const ORGAN_TYPES: OrganType[] = ["KIDNEY", "LIVER", "HEART", "LUNGS", "PANCREAS"];

export const BLOOD_LABEL: Record<BloodGroup, string> = {
  A_POS: "A+", A_NEG: "A−", B_POS: "B+", B_NEG: "B−", AB_POS: "AB+", AB_NEG: "AB−", O_POS: "O+", O_NEG: "O−",
};

export const ORGAN_LABEL: Record<OrganType, string> = {
  KIDNEY: "Kidney", LIVER: "Liver", HEART: "Heart", LUNGS: "Lungs", PANCREAS: "Pancreas",
};

// Default cold-ischemia preservation window per organ, in hours.
export const DEFAULT_TTL_HOURS: Record<OrganType, number> = {
  HEART: 4, LUNGS: 6, LIVER: 12, PANCREAS: 12, KIDNEY: 36,
};

export const ROLE_LABEL: Record<Role, string> = {
  ROLE_COORDINATOR: "Hospital Coordinator",
  ROLE_CENTRAL_ADMIN: "Central Allocation Admin",
  ROLE_SURGEON: "Transplant Surgeon",
  ROLE_ADMIN: "System Administrator",
};

export const ROLE_HOME: Record<Role, "/coordinator" | "/allocation" | "/surgeon" | "/admin"> = {
  ROLE_COORDINATOR: "/coordinator",
  ROLE_CENTRAL_ADMIN: "/allocation",
  ROLE_SURGEON: "/surgeon",
  ROLE_ADMIN: "/admin",
};

export const REJECTION_LABEL: Record<RejectionReason, string> = {
  ORGAN_QUALITY: "Organ quality incompatible",
  CLINICAL_INSTABILITY: "Recipient medically unstable",
  LOGISTICAL_FAILURE: "Logistical infeasibility",
};
