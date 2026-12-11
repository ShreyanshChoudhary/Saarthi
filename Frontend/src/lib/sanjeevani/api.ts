/**
 * Network layer laid out like saarthi-frontend/src/api/*. Each call names the Spring Boot
 * endpoint it maps to; today they resolve against the in-browser store so the preview works
 * without a server. To go live, replace each body with an axios/fetch call to API_BASE_URL
 * carrying `Authorization: Bearer <jwt>`.
 */
import { actions } from "./store";

export const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? "http://localhost:8080";

export const ENDPOINTS = {
  login: "POST /api/auth/login",
  registerDonor: "POST /api/coordinator/donors",
  registerRecipient: "POST /api/coordinator/recipients",
  runMatch: "POST /api/allocation/organs/{organId}/match",
  dispatchOffer: "POST /api/allocation/organs/{organId}/dispatch",
  decideOffer: "POST /api/surgeon/offers/{offerId}/decision",
  createHospital: "POST /api/admin/hospitals",
  toggleHospital: "PATCH /api/admin/hospitals/{id}/status",
  createUser: "POST /api/admin/users",
  updateUser: "PATCH /api/admin/users/{id}",
  updateConfig: "PUT /api/admin/config",
  auditLogs: "GET /api/admin/audit-logs",
} as const;

// authApi.js
export const authApi = { endpoint: ENDPOINTS.login };
// coordinatorApi.js
export const coordinatorApi = { registerDonor: actions.registerDonor, registerRecipient: actions.registerRecipient };
// allocationApi.js
export const allocationApi = { runMatch: actions.runMatch, dispatchOffer: actions.dispatchOffer };
// surgeonApi.js
export const surgeonApi = { decideOffer: actions.decideOffer };
// adminApi
export const adminApi = {
  addHospital: actions.addHospital,
  toggleHospital: actions.toggleHospital,
  addUser: actions.addUser,
  updateUser: actions.updateUser,
  updateConfig: actions.updateConfig,
  resetDemo: actions.reset,
};
