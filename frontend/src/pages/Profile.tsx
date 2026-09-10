import React, { useEffect, useState } from "react";
import { EmailVerificationNotice } from "./EmailSecurity";
import { useAuth } from "../hooks/useAuth";
import { useStore } from "../hooks/useStore";
import api, { errorMessage } from "../services/api";
import { Address, Order } from "../types";
import { Button } from "../components/Common/Button";
import {
  Field,
  ErrorNotice,
  AddressFields,
  emptyAddress,
  OrderCard,
} from "../components/Common/Commerce";

export function AuthForm() {
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const accept = useAuth((s) => s.accept);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      accept(
        (await api.post(register ? "/auth/register" : "/auth/login", data))
          .data,
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-md mx-auto aura-panel space-y-6">
      <h1 className="text-3xl font-serif italic">
        {register ? "Join AuraStyle" : "Welcome back"}
      </h1>
      <p className="text-sm text-neutral-500">
        Sign in to save addresses, place orders and track your collection.
      </p>
      <ErrorNotice message={error} />
      <form onSubmit={submit} className="space-y-4">
        {register && (
          <Field
            label="Full name"
            name="name"
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={register ? 12 : 1}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
        {register && (
          <p className="text-sm text-neutral-500">
            Use at least 12 characters.
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
        </Button>
      </form>
      {!register && (
        <button
          className="block underline text-sm"
          onClick={() => useStore.getState().setActivePage("forgot-password")}
        >
          Forgot password?
        </button>
      )}
      <button
        className="underline text-sm"
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register
          ? "Already a member? Sign in"
          : "New to AuraStyle? Create an account"}
      </button>
    </div>
  );
}
export function AccountGate({
  children,
  verified = false,
}: {
  children: React.ReactNode;
  verified?: boolean;
}) {
  const { user, ready, error, refresh } = useAuth();
  if (!ready)
    return (
      <p role="status" className="py-12 text-center">
        Loading your account…
      </p>
    );
  if (error)
    return (
      <div className="aura-panel">
        <ErrorNotice message={error} />
        <Button onClick={refresh}>Retry</Button>
      </div>
    );
  return user ? (
    verified && !user.emailVerified ? (
      <EmailVerificationNotice />
    ) : (
      <>{children}</>
    )
  ) : (
    <AuthForm />
  );
}
function Addresses() {
  const [items, setItems] = useState<Address[]>([]),
    [value, setValue] = useState<Address>({ ...emptyAddress }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const showToast = useStore((s) => s.showToast);
  const load = () => api.get("/addresses").then((r) => setItems(r.data));
  useEffect(() => {
    load().catch((e) => setError(errorMessage(e)));
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.request({
        method: value.id ? "put" : "post",
        url: value.id ? `/addresses/${value.id}` : "/addresses",
        data: value,
      });
      await load();
      setValue({ ...emptyAddress });
      showToast("Address saved.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: number) {
    setBusy(true);
    try {
      await api.delete(`/addresses/${id}`);
      await load();
      if (value.id === id) setValue({ ...emptyAddress });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="aura-panel space-y-5">
      <h2 className="text-2xl font-serif">Saved addresses</h2>
      <ErrorNotice message={error} />
      {items.length === 0 && (
        <p className="text-sm text-neutral-500">No addresses saved yet.</p>
      )}
      {items.map((a) => (
        <div
          key={a.id}
          className="flex flex-wrap justify-between gap-3 border-b border-neutral-500/20 pb-3"
        >
          <p className="text-sm">
            {a.name} · {a.line1}, {a.city}, {a.postalCode}
          </p>
          <div className="flex gap-4 text-sm">
            <button disabled={busy} onClick={() => setValue(a)}>
              Edit
            </button>
            <button disabled={busy} onClick={() => remove(a.id!)}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <form onSubmit={save} className="space-y-4">
        <AddressFields value={value} onChange={setValue} />
        <div className="flex gap-3">
          <Button type="submit" disabled={busy}>
            {value.id ? "Update address" : "Save address"}
          </Button>
          {value.id && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setValue({ ...emptyAddress })}
            >
              Cancel edit
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
function Account() {
  const { user, accept, logout } = useAuth();
  const showToast = useStore((s) => s.showToast);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState<Order[]>([]),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(0),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api
      .get("/orders", { params: { page } })
      .then((r) => {
        setOrders(r.data.items);
        setPages(r.data.pages);
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [page]);
  async function save(e: React.FormEvent<HTMLFormElement>, password = false) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    try {
      const data = Object.fromEntries(new FormData(form));
      if (password) {
        accept((await api.post("/account/password", data)).data);
        form.reset();
      } else {
        const r = await api.patch("/account", data);
        useAuth.setState({ user: r.data.user });
      }
      showToast(
        password
          ? "Password changed. Other sessions were signed out."
          : "Profile saved.",
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-4xl font-serif italic">Your private salon</h1>
          <p className="mt-2 text-neutral-500">Welcome, {user!.name}</p>
        </div>
        <div className="flex gap-3">
          {user!.role === "admin" && (
            <Button onClick={() => useStore.getState().setActivePage("admin")}>
              Manage store
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => logout().catch((e) => setError(errorMessage(e)))}
          >
            Sign out
          </Button>
        </div>
      </header>
      <ErrorNotice message={error} />
      <EmailVerificationNotice />
      <div className="grid lg:grid-cols-2 gap-8">
        <section className="aura-panel space-y-6">
          <h2 className="text-2xl font-serif">Account & security</h2>
          <p className="text-sm break-all">{user!.email}</p>
          <form onSubmit={(e) => save(e)} className="space-y-4">
            <Field
              label="Full name"
              name="name"
              defaultValue={user!.name}
              minLength={2}
              maxLength={100}
              required
            />
            <Button type="submit" disabled={busy}>
              Save profile
            </Button>
          </form>
          <form
            onSubmit={(e) => save(e, true)}
            className="space-y-4 border-t border-neutral-500/20 pt-6"
          >
            <Field
              label="Current password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
            <Field
              label="New password"
              name="newPassword"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete="new-password"
            />
            <Button type="submit" disabled={busy}>
              Change password
            </Button>
          </form>
        </section>
        <Addresses />
      </div>
      <section className="space-y-4">
        <h2 className="text-3xl font-serif">Your orders</h2>
        {loading ? (
          <p role="status">Loading orders…</p>
        ) : orders.length === 0 ? (
          <div className="aura-panel">
            <p>You have no orders yet.</p>
            <Button
              onClick={() => useStore.getState().setActivePage("shop")}
              className="mt-4"
            >
              Explore collections
            </Button>
          </div>
        ) : (
          orders.map((order) => <OrderCard key={order.id} order={order} />)
        )}
        {pages > 1 && (
          <div className="flex gap-4">
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <span>
              {page} / {pages}
            </span>
            <Button disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
export const Profile = () => (
  <div className="max-w-6xl mx-auto px-5 py-12">
    <AccountGate>
      <Account />
    </AccountGate>
  </div>
);
