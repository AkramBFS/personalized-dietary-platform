"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Bell, AlertCircle, CheckCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import { formatDate } from "@/lib/formatters";

interface Notification {
  id: number;
  title: string;
  message: string;
  target_type?: string;
  target_id?: number;
  is_read: boolean;
  created_at: string;
  sender?: {
    username?: string;
  };
}

function resolveNotificationHref(
  notification: Notification,
  role?: "client" | "nutritionist" | "high_admin"
): string | null {
  const type = (notification.target_type || "").toLowerCase();
  const base =
    role === "high_admin"
      ? "/admin"
      : role === "nutritionist"
      ? "/nutritionist"
      : "/client";

  if (type.includes("consultation")) {
    return role === "high_admin" ? "/admin/users" : `${base}/consultations`;
  }
  if (type.includes("plan")) {
    if (role === "high_admin") return "/admin/plans";
    if (role === "nutritionist") return "/nutritionist/marketplace-plans";
    return notification.target_id
      ? `/client/meal-plans/${notification.target_id}`
      : "/client/meal-plans";
  }
  if (type.includes("post") || type.includes("community")) {
    return role === "high_admin" ? "/admin/moderation" : "/client/community";
  }
  if (type.includes("inquiry") || type.includes("feedback")) {
    return role === "high_admin" ? "/admin/inquiries" : `${base}/support`;
  }
  if (type.includes("approval") || type.includes("nutritionist")) {
    return role === "high_admin" ? "/admin/approvals" : `${base}/profile`;
  }
  return null;
}

export function NotificationDropdown({
  role,
}: {
  role?: "client" | "nutritionist" | "high_admin";
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await api.get("notifications/");
      let data = response.data;
      if (data && data.data) data = data.data;
      if (data && data.results) data = data.results;
      setNotifications(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: unknown) {
      setError(getUserFacingErrorMessage(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
    const interval = setInterval(() => {
      void fetchNotifications();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleNotificationClick = async (notification: Notification) => {
    const targetHref = resolveNotificationHref(notification, role);

    if (!notification.is_read) {
      const snapshot = notifications;
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      try {
        await api.patch(`notifications/${notification.id}/read/`);
      } catch (err: unknown) {
        setNotifications(snapshot);
        toast.error(
          getUserFacingErrorMessage(err, "Could not mark notification as read.")
        );
      }
    }

    if (targetHref) {
      setIsOpen(false);
      router.push(targetHref);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    const snapshot = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await api.patch("notifications/read-all/");
      toast.success("All notifications marked as read.");
    } catch (err: unknown) {
      setNotifications(snapshot);
      toast.error(
        getUserFacingErrorMessage(err, "Could not mark all notifications as read.")
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <DropdownMenu onOpenChange={setIsOpen} open={isOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
          className="relative size-11 rounded-full border border-border bg-card p-0 text-foreground hover:bg-accent hover:text-accent-foreground cursor-pointer"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2.5 size-2.5 rounded-full bg-destructive ring-2 ring-card"
            />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 sm:w-96 max-h-[420px] overflow-y-auto rounded-xl border border-border bg-card shadow-xl custom-scrollbar"
      >
        <DropdownMenuLabel className="flex items-center justify-between gap-2 py-3 px-3 font-normal">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Notifications</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              isLoading={markingAll}
              onClick={(e) => {
                e.preventDefault();
                void handleMarkAllRead();
              }}
              className="text-xs text-primary hover:text-primary"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />

        {loading && notifications.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Loading notifications…
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-sm text-destructive">
            <AlertCircle className="size-6" aria-hidden="true" />
            <p>{error}</p>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void fetchNotifications()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            You are all caught up.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-border/60">
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                onSelect={(e) => {
                  e.preventDefault();
                  void handleNotificationClick(notification);
                }}
                className="flex cursor-pointer flex-col items-start gap-1 rounded-none px-4 py-3 focus:bg-accent"
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span
                    className={`text-sm font-medium ${
                      !notification.is_read
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {notification.title}
                  </span>
                  {!notification.is_read && (
                    <span
                      aria-label="Unread"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                    />
                  )}
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {notification.message}
                </p>
                <div className="mt-1 flex w-full items-center justify-between text-xs text-muted-foreground">
                  <span>{formatDate(notification.created_at)}</span>
                  {notification.sender?.username && (
                    <span>from {notification.sender.username}</span>
                  )}
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
