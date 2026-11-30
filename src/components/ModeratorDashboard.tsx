"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  STATUSES,
  STATUS_LABELS,
  type Category,
  type Status,
} from "@/lib/constants";
import type { ModeratorRequestView } from "@/lib/service";
import RequestCard from "./RequestCard";
import { Card, ErrorMessage, inputClass, secondaryButtonClass } from "./ui";

type Filter = Status | "all";
type CategoryFilter = Category | "all";

const FILTERS: Filter[] = ["all", ...STATUSES];

export default function ModeratorDashboard() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [reloadKey, setReloadKey] = useState(0);
  const [requests, setRequests] = useState<ModeratorRequestView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    if (category !== "all") params.set("category", category);
    const queryString = params.toString();
    const query = queryString ? `?${queryString}` : "";
    apiFetch<{ requests: ModeratorRequestView[] }>(`/api/moderator/requests${query}`).then(
      (result) => {
        if (cancelled) return;
        setLoading(false);
        if (!result.ok) {
          if (result.status === 401) {
            router.replace("/moderator/login");
            return;
          }
          setError(result.message);
          return;
        }
        setError(null);
        setRequests(result.data.requests);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [filter, category, reloadKey, router]);

  function changeFilter(next: Filter) {
    if (next === filter) return;
    setLoading(true);
    setFilter(next);
  }

  function changeCategory(next: CategoryFilter) {
    if (next === category) return;
    setLoading(true);
    setCategory(next);
  }

  function handleUpdated(updated: ModeratorRequestView) {
    if (filter !== "all" && updated.status !== filter) {
      setLoading(true);
      setReloadKey((k) => k + 1);
      return;
    }
    setRequests((list) => list.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function logout() {
    await apiFetch("/api/moderator/logout", { method: "POST" });
    router.replace("/moderator/login");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Обращения</h1>
        <button type="button" onClick={logout} className={secondaryButtonClass}>
          Выйти
        </button>
      </div>

      <div className="-mx-4 overflow-x-auto px-4" role="tablist" aria-label="Фильтр по статусу">
        <div className="flex w-max gap-2">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => changeFilter(value)}
              className={`min-h-10 rounded-full border px-4 text-sm ${
                filter === value
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {value === "all" ? "Все" : STATUS_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="category-filter" className="text-sm font-medium text-slate-800">
          Категория
        </label>
        <select
          id="category-filter"
          value={category}
          onChange={(e) => changeCategory(e.target.value as CategoryFilter)}
          className={`${inputClass} mt-1 sm:w-auto`}
        >
          <option value="all">Все категории</option>
          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <p className="text-sm text-slate-500">Загрузка…</p>
      ) : requests.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">Обращений нет.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {requests.map((item) => (
            <li key={`${item.id}-${item.updatedAt}`}>
              <RequestCard request={item} onUpdated={handleUpdated} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
