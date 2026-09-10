import axios from "axios";
let csrfToken = "";
export const setCsrf = (value: string | null) => {
  csrfToken = value || "";
};
const api = axios.create({
  baseURL: "/api",
  timeout: 60000,
  withCredentials: true,
});
api.interceptors.request.use((config) => {
  if (csrfToken && !["get", "head", "options"].includes(config.method || "get"))
    config.headers["X-CSRF-Token"] = csrfToken;
  return config;
});
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error))
    return (
      error.response?.data?.error ||
      (error.code === "ECONNABORTED"
        ? "The request timed out. Please try again."
        : "Cannot reach the store. Check your connection and retry.")
    );
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !String(error.config?.url).startsWith("/auth/login")
    )
      window.dispatchEvent(new Event("aurastyle-session-expired"));
    return Promise.reject(error);
  },
);
export default api;
