// In-browser stand-in for the Spring Boot services (DonorService, RecipientService,
// AllocationService, OfferWorkflowService, AuditService, OrganTtlScheduler).
import { useSyncExternalStore } from "react";
import { DEFAULT_TTL_HOURS, ORGAN_LABEL } from "./constants";
import { isOrganViable, organExpiresAt, rankCandidates } from "./engine";
import { createSeed, type AppState } from "./seed";
import type {
  AuditLog, BloodGroup, EngineConfig, HlaProfile, Hospital, OrganType, RejectionReason, Role, User,
} from "./types";

const STORAGE_KEY = "sanjeevani-state-v1";
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;
const refCode = (p: string) => `${p}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

let state: AppState = createSeed(Date.now());
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw) as AppState;
  } catch {
    /* fall back to seed */
  }
}

function commit(next: AppState) {
  state = next;
  if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function getState() {
  load();
  return state;
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  const snapshot = useSyncExternalStore(
    (cb) => {
      load();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getState,
    () => state,
  );
  return selector(snapshot);
}

export interface Actor {
  email: string;
  role: Role | "SYSTEM";
}

function audit(s: AppState, actor: Actor, eventType: string, entityName: string, entityId: string, details: string, status: AuditLog["status"] = "SUCCESS"): AuditLog[] {
  const entry: AuditLog = {
    id: uid("a"), eventType, entityName, entityId, performedBy: actor.email, role: actor.role, details, status,
    timestamp: Date.now(), ip: actor.role === "SYSTEM" ? "10.0.0.1" : "10.12.4.27",
  };
  return [entry, ...s.audit];
}

const SYSTEM: Actor = { email: "scheduler", role: "SYSTEM" };

/** Sends the offer to the best-ranked candidate still queued, or flags the organ as unplaced. */
function cascade(s: AppState, organId: string, actor: Actor): AppState {
  const next = s.matches.filter((m) => m.organId === organId && m.status === "QUEUED").sort((a, b) => a.rank - b.rank)[0];
  if (!next) {
    return { ...s, audit: audit(s, actor, "CASCADE_EXHAUSTED", "Organ", organId, "No remaining candidates in ranked list", "WARNING") };
  }
  const rec = s.recipients.find((r) => r.id === next.recipientId)!;
  const now = Date.now();
  const offer = {
    id: uid("of"), matchResultId: next.id, organId, recipientId: rec.id, hospitalId: rec.hospitalId,
    dispatchedAt: now, expiresAt: now + s.config.offerWindowMinutes * 60_000, status: "PENDING" as const,
  };
  const hosp = s.hospitals.find((h) => h.id === rec.hospitalId);
  const withOffer: AppState = {
    ...s,
    offers: [offer, ...s.offers],
    matches: s.matches.map((m) => (m.id === next.id ? { ...m, status: "PENDING" } : m)),
  };
  return { ...withOffer, audit: audit(withOffer, actor, "OFFER_DISPATCHED", "OrganOffer", offer.id, `Offer sent to ${hosp?.name ?? "hospital"} (rank #${next.rank}) · ${rec.anonymizedCode}`) };
}

export const actions = {
  reset() {
    commit(createSeed(Date.now()));
  },

  logLogin(user: User) {
    const s = getState();
    commit({ ...s, audit: audit(s, { email: user.email, role: user.role }, "USER_LOGIN", "User", user.id, "JWT issued") });
  },

  registerDonor(actor: Actor, input: {
    hospitalId: string; age: number; bloodGroup: BloodGroup; hlaProfile: HlaProfile;
    serologyCleared: { hiv: boolean; hbv: boolean; hcv: boolean }; organs: OrganType[]; extractionTimestamp: number;
  }) {
    const s = getState();
    const donorId = uid("d");
    const donorRefCode = refCode("DNR");
    const donor = { id: donorId, donorRefCode, hospitalId: input.hospitalId, age: input.age, bloodGroup: input.bloodGroup, hlaProfile: input.hlaProfile, serologyCleared: input.serologyCleared, createdAt: Date.now() };
    const organs = input.organs.map((t) => ({ id: uid("o"), donorId, organType: t, extractionTimestamp: input.extractionTimestamp, maxTtlHours: DEFAULT_TTL_HOURS[t], status: "AVAILABLE" as const }));
    const next = { ...s, donors: [donor, ...s.donors], organs: [...organs, ...s.organs] };
    commit({ ...next, audit: audit(next, actor, "DONOR_REGISTERED", "Donor", donorId, `${donorRefCode} with ${organs.length} organ(s) (${input.organs.map((o) => ORGAN_LABEL[o]).join(", ")})`) });
    return donorRefCode;
  },

  registerRecipient(actor: Actor, input: {
    hospitalId: string; age: number; bloodGroup: BloodGroup; hlaProfile: HlaProfile; organNeeded: OrganType; urgencyScore: number; listedAt: number;
  }) {
    const s = getState();
    const r = { ...input, id: uid("r"), anonymizedCode: refCode("RCP"), isActive: true };
    const next = { ...s, recipients: [r, ...s.recipients] };
    commit({ ...next, audit: audit(next, actor, "RECIPIENT_REGISTERED", "Recipient", r.id, `${r.anonymizedCode} · ${ORGAN_LABEL[r.organNeeded]} · MELD ${r.urgencyScore}`) });
    return r.anonymizedCode;
  },

  runMatch(actor: Actor, organId: string) {
    const s = getState();
    const organ = s.organs.find((o) => o.id === organId);
    const donor = organ && s.donors.find((d) => d.id === organ.donorId);
    if (!organ || !donor) return 0;
    const t0 = performance.now();
    const ranked = rankCandidates({ organ, donor, recipients: s.recipients, hospitals: s.hospitals, config: s.config, now: Date.now() }).map((m) => ({ ...m, id: uid("m") }));
    const ms = Math.max(1, Math.round(performance.now() - t0));
    // Expire any open offer for this organ before re-ranking.
    const offers = s.offers.map((o) => (o.organId === organId && o.status === "PENDING" ? { ...o, status: "EXPIRED_TIMED_OUT" as const } : o));
    const next = { ...s, offers, matches: [...s.matches.filter((m) => m.organId !== organId), ...ranked] };
    commit({ ...next, audit: audit(next, actor, "MATCH_EXECUTED", "Organ", organId, `Engine ranked ${ranked.length} candidates in ${ms} ms`) });
    return ranked.length;
  },

  dispatchOffer(actor: Actor, organId: string) {
    const s = getState();
    if (s.offers.some((o) => o.organId === organId && o.status === "PENDING")) return;
    commit(cascade(s, organId, actor));
  },

  decideOffer(actor: Actor, offerId: string, decision: { accept: true } | { accept: false; reason: RejectionReason; note?: string }) {
    const s = getState();
    const offer = s.offers.find((o) => o.id === offerId);
    if (!offer || offer.status !== "PENDING") return;
    if (decision.accept) {
      const next: AppState = {
        ...s,
        offers: s.offers.map((o) => (o.id === offerId ? { ...o, status: "ACCEPTED" } : o)),
        matches: s.matches.map((m) => (m.id === offer.matchResultId ? { ...m, status: "ACCEPTED" } : m)),
        organs: s.organs.map((o) => (o.id === offer.organId ? { ...o, status: "ALLOCATED" } : o)),
        recipients: s.recipients.map((r) => (r.id === offer.recipientId ? { ...r, isActive: false } : r)),
      };
      commit({ ...next, audit: audit(next, actor, "OFFER_ACCEPTED", "OrganOffer", offerId, "Organ accepted; procurement & transport logistics initiated") });
      return;
    }
    const rejected: AppState = {
      ...s,
      offers: s.offers.map((o) => (o.id === offerId ? { ...o, status: "REJECTED", rejectionReason: decision.reason } : o)),
      matches: s.matches.map((m) => (m.id === offer.matchResultId ? { ...m, status: "REJECTED" } : m)),
    };
    const logged = { ...rejected, audit: audit(rejected, actor, "OFFER_REJECTED", "OrganOffer", offerId, `Reason: ${decision.reason}${decision.note ? ` — ${decision.note}` : ""}`, "WARNING") };
    commit(cascade(logged, offer.organId, SYSTEM));
  },

  /** OrganTtlScheduler: expire timed-out offers (cascading) and organs past cold-ischemia. */
  sweep(now = Date.now()) {
    let s = getState();
    let changed = false;
    for (const offer of s.offers.filter((o) => o.status === "PENDING" && o.expiresAt <= now)) {
      changed = true;
      s = {
        ...s,
        offers: s.offers.map((o) => (o.id === offer.id ? { ...o, status: "EXPIRED_TIMED_OUT" } : o)),
        matches: s.matches.map((m) => (m.id === offer.matchResultId ? { ...m, status: "EXPIRED_TIMED_OUT" } : m)),
      };
      s = { ...s, audit: audit(s, SYSTEM, "OFFER_EXPIRED", "OrganOffer", offer.id, "Surgeon response window elapsed — re-routing", "WARNING") };
      const organ = s.organs.find((o) => o.id === offer.organId);
      if (organ && isOrganViable(organ, now)) s = cascade(s, offer.organId, SYSTEM);
    }
    for (const organ of s.organs.filter((o) => o.status === "AVAILABLE" && organExpiresAt(o) <= now)) {
      changed = true;
      s = {
        ...s,
        organs: s.organs.map((o) => (o.id === organ.id ? { ...o, status: "EXPIRED" } : o)),
        offers: s.offers.map((o) => (o.organId === organ.id && o.status === "PENDING" ? { ...o, status: "EXPIRED_TIMED_OUT" } : o)),
      };
      s = { ...s, audit: audit(s, SYSTEM, "ORGAN_EXPIRED", "Organ", organ.id, `${ORGAN_LABEL[organ.organType]} exceeded ${organ.maxTtlHours}h cold-ischemia window`, "WARNING") };
    }
    if (changed) commit(s);
  },

  addHospital(actor: Actor, h: Omit<Hospital, "id" | "isActive">) {
    const s = getState();
    const hospital = { ...h, id: uid("h"), isActive: true };
    const next = { ...s, hospitals: [...s.hospitals, hospital] };
    commit({ ...next, audit: audit(next, actor, "HOSPITAL_CREATED", "Hospital", hospital.id, `${h.name}, ${h.city} (${h.licenseNo})`) });
  },

  toggleHospital(actor: Actor, id: string) {
    const s = getState();
    const h = s.hospitals.find((x) => x.id === id);
    if (!h) return;
    const next = { ...s, hospitals: s.hospitals.map((x) => (x.id === id ? { ...x, isActive: !x.isActive } : x)) };
    commit({ ...next, audit: audit(next, actor, h.isActive ? "HOSPITAL_DEACTIVATED" : "HOSPITAL_ACTIVATED", "Hospital", id, h.name) });
  },

  addUser(actor: Actor, u: Omit<User, "id" | "isActive">) {
    const s = getState();
    const user = { ...u, id: uid("u"), isActive: true };
    const next = { ...s, users: [...s.users, user] };
    commit({ ...next, audit: audit(next, actor, "USER_PROVISIONED", "User", user.id, `${u.email} as ${u.role}`) });
  },

  updateUser(actor: Actor, id: string, patch: Partial<Pick<User, "role" | "isActive">>) {
    const s = getState();
    const u = s.users.find((x) => x.id === id);
    if (!u) return;
    const next = { ...s, users: s.users.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    const what = patch.role ? `Role → ${patch.role}` : patch.isActive ? "Reactivated" : "Suspended";
    commit({ ...next, audit: audit(next, actor, "USER_UPDATED", "User", id, `${u.email}: ${what}`) });
  },

  updateConfig(actor: Actor, config: EngineConfig) {
    const s = getState();
    const next = { ...s, config };
    commit({ ...next, audit: audit(next, actor, "CONFIG_UPDATED", "EngineConfig", "global", `Weights U${config.urgencyWeight}/H${config.hlaWeight}/W${config.waitWeight}/P${config.proximityWeight} · window ${config.offerWindowMinutes} min`) });
  },
};
