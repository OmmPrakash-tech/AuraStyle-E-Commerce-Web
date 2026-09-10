import React, { useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../Common/Button";
import { ErrorNotice } from "../Common/Commerce";
export function Reviews({ productId }: { productId: number }) {
  const user = useAuth((s) => s.user);
  const [reviews, setReviews] = useState<any[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(0);
  const load = () =>
    api
      .get(`/products/${productId}/reviews`, { params: { page } })
      .then((r) => {
        setReviews(r.data.items);
        setPages(r.data.pages);
      });
  useEffect(() => {
    load().catch((e) => setError(errorMessage(e)));
  }, [productId, page]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    try {
      await api.post(`/products/${productId}/reviews`, {
        text: data.text,
        rating: Number(data.rating),
      });
      await load();
      form.reset();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <h2 className="text-3xl font-serif">Customer reviews</h2>
      <ErrorNotice message={error} />
      {reviews.length === 0 && (
        <p className="text-neutral-500">No reviews yet.</p>
      )}
      {reviews.map((r) => (
        <article key={r.id} className="aura-panel">
          <p className="font-medium">
            {r.name} · {r.rating}/5
          </p>
          <p className="mt-2 text-sm whitespace-pre-wrap">{r.text}</p>
        </article>
      ))}
      {pages > 1 && (
        <div className="flex gap-3">
          <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous reviews
          </Button>
          <Button disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next reviews
          </Button>
        </div>
      )}
      {user && (
        <form onSubmit={submit} className="aura-panel space-y-4">
          <p className="text-sm text-neutral-500">
            You can review a product after your order is delivered.
          </p>
          <label className="block">
            Rating
            <select name="rating" className="aura-input mt-2">
              {[5, 4, 3, 2, 1].map((v) => (
                <option key={v} value={v}>
                  {v} stars
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Your review
            <textarea
              name="text"
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              className="aura-input mt-2"
            />
          </label>
          <Button type="submit" disabled={busy}>
            Submit review
          </Button>
        </form>
      )}
    </section>
  );
}
