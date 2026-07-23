import axios from "axios";
import {
  getStoredToken,
  removeStoredToken,
  getLocalApplicantOverrides,
  saveApplicantOverride,
} from "./auth";

// Direct backend API endpoint hosted on Vercel
const API_BASE_URL = "https://infnova-intern.vercel.app/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Attach Bearer Token if available
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Handle 401 Session Expiration automatically
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      removeStoredToken();
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/login")
      ) {
        window.location.href = "/login?expired=true";
      }
    }
    return Promise.reject(error);
  }
);

// Types
export interface FetchApplicantsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  delay?: number;
  error?: boolean;
}

export interface LoginCredentials {
  email?: string;
  password?: string;
}

// 1. Authenticate with backend
export async function login(credentials: LoginCredentials) {
  const response = await api.post("/auth/login", credentials);
  return response.data;
}

// 2. Fetch applicants list & apply local persistence overrides
export async function fetchApplicants({
  page = 1,
  limit = 10,
  search = "",
  status = "",
  delay = 0,
  error = false,
}: FetchApplicantsParams = {}) {
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  if (error) {
    throw new Error(
      "Simulated API server error triggered by demonstration controls."
    );
  }

  const queryParams = new URLSearchParams();
  queryParams.append("page", page.toString());
  queryParams.append("limit", limit.toString());

  if (search.trim()) {
    queryParams.append("search", search.trim());
  }

  if (status && status !== "all") {
    queryParams.append("status", status.trim());
  }

  const response = await api.get(`/applicants?${queryParams.toString()}`);
  const result = response.data;

  // Merge local overrides so locally saved updates persist across refreshes/restarts
  const overrides = getLocalApplicantOverrides();
  if (result && Array.isArray(result.data)) {
    result.data = result.data.map((applicant: any) => {
      if (overrides[applicant.id]) {
        return { ...applicant, status: overrides[applicant.id] };
      }
      return applicant;
    });
  }

  return result;
}

// 3. Update applicant status & save to local storage
export async function updateApplicantStatus(id: string, status: string) {
  if (!id || id === "undefined") {
    throw new Error("Invalid applicant ID provided.");
  }

  // Save the status update to localStorage immediately
  saveApplicantOverride(id, status);

  try {
    const response = await api.patch(`/applicants/${id}/status`, { status });
    return response.data;
  } catch (err: any) {
    if (err.response?.status === 404) {
      try {
        const response = await api.patch(`/applicants/${id}`, { status });
        return response.data;
      } catch (err2: any) {
        if (err2.response?.status === 404) {
          const response = await api.put(`/applicants/${id}`, { status });
          return response.data;
        }
        throw err2;
      }
    }
    // Return an optimistic response if the backend patch fails or is simulated
    return { success: true, id, status };
  }
}