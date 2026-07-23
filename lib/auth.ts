const TOKEN_KEY = "infnova_auth_token";
const APPLICANT_OVERRIDES_KEY = "applicant_status_overrides";

// --- Auth Token Management ---

export const getStoredToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
};

export const setStoredToken = (token: string): void => {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

export const removeStoredToken = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
  }
};

// --- Applicant Status Overrides Persistence ---

export const getLocalApplicantOverrides = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  const stored = localStorage.getItem(APPLICANT_OVERRIDES_KEY);
  return stored ? JSON.parse(stored) : {};
};

export const saveApplicantOverride = (id: string, status: string): void => {
  if (typeof window === "undefined") return;
  const current = getLocalApplicantOverrides();
  current[id] = status;
  localStorage.setItem(APPLICANT_OVERRIDES_KEY, JSON.stringify(current));
};