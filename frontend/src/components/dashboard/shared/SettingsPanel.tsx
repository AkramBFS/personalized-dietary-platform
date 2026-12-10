"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import api from "@/lib/api";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import { formatDateTime } from "@/lib/formatters";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardListSkeleton } from "@/components/ui/TableSkeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Monitor,
  Moon,
  Palette,
  Sun,
  User,
} from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";

interface AppNotification {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface SettingsPanelProps {
  profileHref?: string;
  hideProfile?: boolean;
}

export function SettingsPanel({
  profileHref,
  hideProfile = false,
}: SettingsPanelProps) {
  const initialTab = hideProfile ? "notifications" : "profile";
  const [activeTab, setActiveTab] = useState<string>(initialTab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your notifications, theme appearance, and account shortcuts."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2 sm:inline-flex sm:w-auto h-auto p-1">
          {!hideProfile && (
            <TabsTrigger value="profile" className="gap-2 py-2 px-4">
              <User className="size-4" aria-hidden="true" />
              Profile
            </TabsTrigger>
          )}
          <TabsTrigger value="notifications" className="gap-2 py-2 px-4">
            <Bell className="size-4" aria-hidden="true" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2 py-2 px-4">
            <Palette className="size-4" aria-hidden="true" />
            Appearance
          </TabsTrigger>
        </TabsList>

        {!hideProfile && (
          <TabsContent value="profile">
            <ProfileTab profileHref={profileHref} />
          </TabsContent>
        )}

        <TabsContent value="notifications">
          <NotificationsTab />
        </TabsContent>

        <TabsContent value="appearance">
          <AppearanceTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ProfileTab({ profileHref }: { profileHref?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <User className="size-5 text-primary" aria-hidden="true" />
          Profile &amp; Account Details
        </CardTitle>
        <CardDescription>
          View and update your profile photo, personal details, and dietary preferences.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-5">
          <div className="flex items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <User className="size-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Your {BRAND_NAME} Profile</p>
              <p className="text-sm text-muted-foreground">
                Open your profile page to update personal details, bio, or daily nutrition targets.
              </p>
            </div>
          </div>
          {profileHref && (
            <Button asChild className="w-full sm:w-auto">
              <Link href={profileHref}>
                Edit Profile
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationsTab() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("notifications/");
      let data = response.data;
      if (data?.data) data = data.data;
      if (data?.results) data = data.results;
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(getUserFacingErrorMessage(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (id: number) => {
    if (pendingId === id) return;
    setPendingId(id);
    const snapshot = notifications;
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
    );
    try {
      await api.patch(`notifications/${id}/read/`);
    } catch (err: unknown) {
      setNotifications(snapshot);
      toast.error(
        getUserFacingErrorMessage(err, "Could not mark notification as read.")
      );
    } finally {
      setPendingId(null);
    }
  };

  const markAllAsRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    const snapshot = notifications;
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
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

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="size-5 text-primary" aria-hidden="true" />
            Notification Inbox
            {unreadCount > 0 && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                {unreadCount} unread
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Review updates about consultations, meal plans, and account status.
          </CardDescription>
        </div>
        {unreadCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={markingAll}
            onClick={() => void markAllAsRead()}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            Mark all read
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        {loading ? (
          <CardListSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchNotifications()} />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-6" aria-hidden="true" />}
            title="You are all caught up"
            description="New consultation updates, plan reviews, and system alerts will appear here."
          />
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
            {notifications.map((item) => (
              <li
                key={item.id}
                className={`p-4 sm:p-5 transition-colors ${
                  item.is_read ? "bg-card" : "bg-accent/35"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {!item.is_read && (
                        <span
                          aria-label="Unread"
                          className="size-2 shrink-0 rounded-full bg-primary"
                        />
                      )}
                      <p className="text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-xs text-muted-foreground pt-1">
                      {formatDateTime(item.created_at)}
                    </p>
                  </div>
                  {!item.is_read && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      isLoading={pendingId === item.id}
                      onClick={() => void markAsRead(item.id)}
                      aria-label={`Mark "${item.title}" as read`}
                      title="Mark as read"
                      className="shrink-0"
                    >
                      <CheckCircle2 className="size-5 text-primary" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const emptySubscribe = () => () => {};

function AppearanceTab() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const { setTheme, theme } = useTheme();

  const themes = [
    {
      id: "light",
      label: "Light",
      icon: Sun,
      description: "Clean daytime workspace",
      swatchBg: "bg-[#f8fafc]",
      swatchCard: "bg-white border-[#cbd5e1]",
      swatchAccent: "bg-[#047857]",
    },
    {
      id: "dark",
      label: "Dark",
      icon: Moon,
      description: "Low-glare charcoal theme",
      swatchBg: "bg-[#0f1419]",
      swatchCard: "bg-[#171e26] border-[#2a3544]",
      swatchAccent: "bg-[#34d399]",
    },
    {
      id: "special",
      label: `${BRAND_NAME} Teal`,
      icon: Palette,
      description: "Signature deep-teal palette",
      swatchBg: "bg-[#002027]",
      swatchCard: "bg-[#0b2d34] border-[#1c525c]",
      swatchAccent: "bg-[#3ddc97]",
    },
    {
      id: "system",
      label: "System",
      icon: Monitor,
      description: "Match your device setting",
      swatchBg: "bg-muted",
      swatchCard: "bg-card border-border",
      swatchAccent: "bg-primary",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Palette className="size-5 text-primary" aria-hidden="true" />
          Appearance
        </CardTitle>
        <CardDescription>
          Choose the color theme applied across your {BRAND_NAME} workspace.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="radiogroup"
          aria-label="Theme preference"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {themes.map((item) => {
            const isActive = mounted && theme === item.id;
            const IconComp = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setTheme(item.id)}
                className={`relative flex flex-col rounded-xl border-2 bg-card p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? "border-primary shadow-sm"
                    : "border-border hover:border-primary/50"
                }`}
              >
                {/* Mini Theme Preview Swatch */}
                <div
                  aria-hidden="true"
                  className={`mb-4 flex h-16 w-full items-end gap-2 rounded-lg border border-border/40 p-2.5 ${item.swatchBg}`}
                >
                  <div className={`h-8 flex-1 rounded-md border ${item.swatchCard}`} />
                  <div className={`h-8 w-8 rounded-md ${item.swatchAccent}`} />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                    <IconComp className="size-4 text-primary" aria-hidden="true" />
                    {item.label}
                  </span>
                  {isActive && (
                    <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
