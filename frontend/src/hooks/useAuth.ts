import { create } from "zustand";
import api, { setCsrf, errorMessage } from "../services/api";
import { User } from "../types";
interface AuthState {
  user: User | null;
  ready: boolean;
  error: string;
  refresh: () => Promise<void>;
  accept: (data: { user: User; csrfToken: string }) => void;
  logout: () => Promise<void>;
}
let pending: Promise<void> | null = null;
export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  error: "",
  accept: (data) => {
    setCsrf(data.csrfToken);
    set({ user: data.user, ready: true, error: "" });
  },
  refresh: () => {
    if (!pending)
      pending = api
        .get("/auth/session")
        .then(({ data }) => {
          setCsrf(data.csrfToken);
          set({ user: data.user, ready: true, error: "" });
        })
        .catch((error) => set({ ready: true, error: errorMessage(error) }))
        .finally(() => {
          pending = null;
        });
    return pending;
  },
  logout: async () => {
    await api.post("/auth/logout");
    setCsrf(null);
    set({ user: null });
  },
}));

window.addEventListener("aurastyle-session-expired", () => {
  setCsrf(null);
  useAuth.setState({ user: null, ready: true, error: "" });
});
