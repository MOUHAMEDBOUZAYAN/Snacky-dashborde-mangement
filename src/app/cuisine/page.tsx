"use client";

import {
  Check,
  ChefHat,
  Clock,
  LogOut,
  Phone,
  Printer,
  StickyNote,
  Truck,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useOrdersListQuery,
  useUpdateOrderStatusMutation,
} from "@/features/orders/hooks";
import {
  orderCustomerLabel,
  orderTypeBadgeClass,
  orderTypeLabel,
} from "@/features/orders/labels";
import { printOrderTicket } from "@/features/orders/ticket-print";
import type { Order, OrderStatus } from "@/features/orders/types";
import { formatPriceDh, shortId } from "@/lib/format";
import {
  localeToggleLabel,
  nextLocale,
  t,
  tReplace,
  type Locale,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

type KitchenTab = "PENDING" | "PREPARING" | "READY";

function playNewOrderBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}

function formatElapsed(iso: string, nowMs: number, locale: Locale): string {
  const diffMin = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return t("kitchenJustNow", locale);
  if (diffMin < 60) {
    return tReplace("kitchenMinutesAgo", { count: diffMin }, locale);
  }
  const hours = Math.floor(diffMin / 60);
  return tReplace("kitchenHoursAgo", { count: hours }, locale);
}

function KitchenOrderCard({
  order,
  nowMs,
  locale,
  busy,
  onUpdateStatus,
}: {
  order: Order;
  nowMs: number;
  locale: Locale;
  busy: boolean;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
}) {
  const [printing, setPrinting] = useState(false);
  const displayNumber =
    order.orderNumber != null ? `#${order.orderNumber}` : `#${shortId(order.id, 6)}`;
  const showCustomer = order.type === "PICKUP" || order.type === "DELIVERY";

  async function handleReprint() {
    setPrinting(true);
    try {
      await printOrderTicket(order);
    } catch {
      // Ignore print errors
    } finally {
      setPrinting(false);
    }
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-brand-orange-100/90 bg-white shadow-sm">
      <CardContent className="space-y-4 p-4 sm:p-5">
        {/* Header: order number + type badge + elapsed */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xl font-bold tracking-tight text-brand-charcoal tabular-nums">
              {displayNumber}
            </span>
            <Badge
              variant="secondary"
              className={cn("font-semibold", orderTypeBadgeClass(order.type))}
            >
              {orderTypeLabel(order.type, locale)}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums">
            <Clock className="size-3.5" />
            {formatElapsed(order.createdAt, nowMs, locale)}
          </span>
        </div>

        {/* Items */}
        <ul className="space-y-2.5">
          {order.items.map((item) => {
            const extras = item.extras.map((e) => e.name).filter(Boolean);
            return (
              <li
                key={item.id}
                className="rounded-xl bg-brand-cream/60 px-3 py-2.5"
              >
                <p className="text-base font-semibold text-brand-charcoal">
                  <span className="text-brand-orange tabular-nums">
                    {item.quantity}×
                  </span>{" "}
                  {item.menuItemName}
                </p>
                {item.size || item.sauce || extras.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                    {item.size ? (
                      <span className="rounded-md bg-white px-2 py-0.5 font-medium text-brand-charcoal ring-1 ring-border">
                        {item.size}
                      </span>
                    ) : null}
                    {item.sauce ? (
                      <span className="rounded-md bg-brand-orange-50 px-2 py-0.5 font-medium text-brand-orange-800 ring-1 ring-brand-orange-200">
                        {item.sauce}
                      </span>
                    ) : null}
                    {extras.map((extra, idx) => (
                      <span
                        key={`${item.id}-extra-${idx}`}
                        className="rounded-md bg-white px-2 py-0.5 font-medium text-brand-charcoal ring-1 ring-border"
                      >
                        + {extra}
                      </span>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>

        {/* Note */}
        {order.note?.trim() ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-sm text-amber-950">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <p className="whitespace-pre-wrap break-words">{order.note.trim()}</p>
          </div>
        ) : null}

        {/* Customer + Total */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-sm">
          {showCustomer ? (
            <div className="min-w-0 space-y-0.5">
              <p className="truncate font-medium text-brand-charcoal">
                {orderCustomerLabel(order.customer, locale)}
              </p>
              {order.customer?.phone ? (
                <a
                  href={`tel:${order.customer.phone}`}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-brand-orange tabular-nums"
                >
                  <Phone className="size-3" />
                  {order.customer.phone}
                </a>
              ) : null}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">
              {orderTypeLabel(order.type, locale)}
            </span>
          )}
          <span className="text-base font-bold text-brand-charcoal tabular-nums">
            {formatPriceDh(order.total)}
          </span>
        </div>

        {/* Actions */}
        {order.status === "PENDING" ? (
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[1fr_auto]">
            <Button
              type="button"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-brand-orange text-base font-semibold text-white hover:bg-brand-orange-600"
              onClick={() => onUpdateStatus(order.id, "PREPARING")}
            >
              <Printer className="size-4" data-icon="inline-start" />
              {t("kitchenAcceptPrint", locale)}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              className="h-12 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onUpdateStatus(order.id, "CANCELLED")}
            >
              <X className="size-4" data-icon="inline-start" />
              {t("cancel", locale)}
            </Button>
          </div>
        ) : null}

        {order.status === "PREPARING" ? (
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[1fr_auto_auto]">
            <Button
              type="button"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-brand-green-600 text-base font-semibold text-white hover:bg-brand-green-700"
              onClick={() => onUpdateStatus(order.id, "READY")}
            >
              <Check className="size-4" data-icon="inline-start" />
              {t("kitchenMarkReady", locale)}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy || printing}
              className="h-12 rounded-xl"
              onClick={handleReprint}
            >
              <Printer className="size-4" data-icon="inline-start" />
              {t("kitchenReprint", locale)}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              className="h-12 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onUpdateStatus(order.id, "CANCELLED")}
            >
              <X className="size-4" data-icon="inline-start" />
              {t("cancel", locale)}
            </Button>
          </div>
        ) : null}

        {order.status === "READY" ? (
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[1fr_auto]">
            {order.type === "DELIVERY" ? (
              <div className="flex h-12 items-center justify-center gap-2 rounded-xl bg-sky-50 px-3 text-sm font-semibold text-sky-900 ring-1 ring-sky-200">
                <Truck className="size-4" />
                {t("kitchenWaitingDriver", locale)}
              </div>
            ) : (
              <Button
                type="button"
                disabled={busy}
                className="h-12 w-full rounded-xl bg-brand-green-600 text-base font-semibold text-white hover:bg-brand-green-700"
                onClick={() => onUpdateStatus(order.id, "COMPLETED")}
              >
                <Check className="size-4" data-icon="inline-start" />
                {t("kitchenMarkDone", locale)}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={busy || printing}
              className="h-12 rounded-xl"
              onClick={handleReprint}
            >
              <Printer className="size-4" data-icon="inline-start" />
              {t("kitchenReprint", locale)}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function CuisinePage() {
  const router = useRouter();
  const { locale, setLocale, clearSession } = useAuth();
  const [tab, setTab] = useState<KitchenTab>("PENDING");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loggingOut, setLoggingOut] = useState(false);

  const pendingQuery = useOrdersListQuery({
    status: "PENDING",
    search: "",
    page: 1,
    pageSize: 50,
  });
  const preparingQuery = useOrdersListQuery({
    status: "PREPARING",
    search: "",
    page: 1,
    pageSize: 50,
  });
  const readyQuery = useOrdersListQuery({
    status: "READY",
    search: "",
    page: 1,
    pageSize: 50,
  });

  const updateStatus = useUpdateOrderStatusMutation();

  // Keep elapsed times fresh every 30s.
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Gentle beep when new PENDING orders arrive.
  const prevPendingRef = useRef<number | null>(null);
  const pendingTotal = pendingQuery.data?.total;
  useEffect(() => {
    if (pendingTotal == null) return;
    if (prevPendingRef.current !== null && pendingTotal > prevPendingRef.current) {
      playNewOrderBeep();
    }
    prevPendingRef.current = pendingTotal;
  }, [pendingTotal]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore network error on logout
    } finally {
      clearSession();
      router.replace("/login");
    }
  }

  const activeQuery =
    tab === "PENDING"
      ? pendingQuery
      : tab === "PREPARING"
        ? preparingQuery
        : readyQuery;

  const orders = activeQuery.data?.items ?? [];
  const mutatingId = updateStatus.isPending
    ? (updateStatus.variables?.id ?? null)
    : null;

  const tabs: { id: KitchenTab; label: string; count: number }[] = [
    {
      id: "PENDING",
      label: t("kitchenTabNew", locale),
      count: pendingQuery.data?.total ?? 0,
    },
    {
      id: "PREPARING",
      label: t("kitchenTabPreparing", locale),
      count: preparingQuery.data?.total ?? 0,
    },
    {
      id: "READY",
      label: t("kitchenTabReady", locale),
      count: readyQuery.data?.total ?? 0,
    },
  ];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 pb-8">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-2 border-b border-brand-orange-100 bg-brand-cream/95 px-4 py-3 backdrop-blur-sm sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-brand-orange text-white shadow-sm shadow-brand-orange/30">
            <ChefHat className="size-5" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-brand-charcoal">
            {t("kitchenTitle", locale)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            className="h-11 min-w-11 rounded-xl px-3 font-semibold"
            onClick={() => setLocale(nextLocale(locale))}
          >
            {localeToggleLabel(locale)}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loggingOut}
            className="h-11 rounded-xl px-3 text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="size-4" data-icon="inline-start" />
            <span className="hidden sm:inline">{t("logout", locale)}</span>
          </Button>
        </div>
      </header>

      {/* Status Tabs */}
      <nav
        aria-label={t("kitchenTitle", locale)}
        className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-1.5 shadow-xs ring-1 ring-brand-orange-100"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-sm",
                active
                  ? "bg-brand-orange text-white shadow-xs"
                  : "text-brand-charcoal hover:bg-brand-orange-50",
              )}
            >
              <span className="truncate">{item.label}</span>
              <span
                className={cn(
                  "inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-bold tabular-nums",
                  active
                    ? "bg-white/20 text-white"
                    : item.id === "PENDING" && item.count > 0
                      ? "bg-brand-orange text-white"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Orders List */}
      {activeQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      ) : activeQuery.isError ? (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-6 text-center text-sm text-destructive">
          {activeQuery.error instanceof Error
            ? activeQuery.error.message
            : t("loading", locale)}
        </p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-orange-200 bg-white/70 px-6 py-14 text-center">
          <p className="text-base font-medium text-muted-foreground">
            {t("kitchenNoOrders", locale)}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              nowMs={nowMs}
              locale={locale}
              busy={mutatingId === order.id}
              onUpdateStatus={(id, status) =>
                updateStatus.mutate({ id, status })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
