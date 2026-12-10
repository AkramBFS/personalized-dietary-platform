"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Calendar,
  Languages,
  Loader2,
  MapPin,
  Star,
} from "lucide-react";
import {
  getNutritionistProfile,
  resolveApiUrl,
  unwrapResponse,
} from "@/lib/api";
import { formatCurrency } from "@/lib/formatters";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";

interface NutritionistPublicProfile {
  nutritionist_id: number;
  username: string;
  profile_photo_url: string | null;
  bio: string;
  years_experience: number;
  consultation_price: number;
  specialization_name: string;
  country_name: string;
  languages: string[];
  rating: number;
  consultation_count?: number;
}

interface NutritionistProfileModalProps {
  id: string | number | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function NutritionistProfileModal({
  id,
  isOpen,
  onClose,
}: NutritionistProfileModalProps) {
  const [profile, setProfile] = useState<NutritionistPublicProfile | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !id) {
      setProfile(null);
      setError(null);
      return;
    }

    let active = true;
    const fetchProfile = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const raw = await getNutritionistProfile(String(id));
        const data = unwrapResponse(raw);
        if (active) setProfile(data as NutritionistPublicProfile);
      } catch (err) {
        console.error("Failed to fetch nutritionist profile:", err);
        if (active) setError("Failed to load profile information.");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void fetchProfile();
    return () => {
      active = false;
    };
  }, [isOpen, id]);

  const avatarSrc = profile?.profile_photo_url
    ? resolveApiUrl(profile.profile_photo_url)
    : "/placeholder-avatar.png";
  const finalRating = Number(profile?.rating ?? 0);
  const hasConsultationCount =
    typeof profile?.consultation_count === "number" &&
    Number.isFinite(profile.consultation_count);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <DialogHeader className="sr-only">
              <DialogTitle>Loading Nutritionist Profile</DialogTitle>
            </DialogHeader>
            <Loader2 className="h-8 w-8 animate-spin text-brand" />
            <p className="text-sm text-muted-foreground">
              Loading nutritionist profile...
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <DialogHeader className="items-center text-center">
              <DialogTitle>Profile Unavailable</DialogTitle>
              <DialogDescription>{error}</DialogDescription>
            </DialogHeader>
            <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        ) : profile ? (
          <div className="space-y-6">
            <DialogHeader>
              <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
                <div className="relative h-24 w-24 shrink-0">
                  <img
                    src={avatarSrc}
                    alt={profile.username}
                    className="h-full w-full rounded-full border-2 border-border object-cover"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      target.onerror = null;
                      target.src = "/placeholder-avatar.png";
                    }}
                  />
                  <span
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-brand text-brand-foreground"
                    title="Verified SVMB Nutritionist"
                  >
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-col items-center gap-2 sm:flex-row">
                    <DialogTitle className="text-2xl font-bold text-foreground">
                      {profile.username}
                    </DialogTitle>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <Star
                        className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                        aria-hidden="true"
                      />
                      {finalRating > 0
                        ? finalRating.toFixed(1)
                        : "No reviews yet"}
                    </span>
                  </div>
                  <DialogDescription className="text-sm font-semibold text-brand">
                    {profile.specialization_name}
                  </DialogDescription>
                  <div className="flex flex-wrap justify-center gap-4 pt-1 text-xs text-muted-foreground sm:justify-start">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {profile.years_experience} Years Experience
                    </span>
                    {profile.country_name ? (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {profile.country_name}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </DialogHeader>

            {/* Key Facts */}
            <div
              className={`grid gap-3 ${hasConsultationCount ? "grid-cols-3" : "grid-cols-2"}`}
            >
              <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Session Rate
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                  {formatCurrency(profile.consultation_price)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Languages
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                  {profile.languages?.length || 0}
                </p>
              </div>
              {hasConsultationCount ? (
                <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Consultations
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                    {profile.consultation_count}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                About
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {profile.bio || "No bio information provided yet."}
              </p>
            </div>

            {/* Languages */}
            {profile.languages && profile.languages.length > 0 ? (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Languages className="h-4 w-4 text-brand" aria-hidden="true" />
                  Spoken Languages
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.languages.map((lang) => (
                    <span
                      key={lang}
                      className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button asChild>
                <Link
                  href={`/consultations/schedule?id=${profile.nutritionist_id}`}
                  onClick={onClose}
                >
                  Book Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
