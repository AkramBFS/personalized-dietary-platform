"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  Plus,
  RefreshCw,
  Salad,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import type { MealType } from "@/lib/client";
import type { AIJobUIStatus } from "@/hooks/useAICalorieTracker";
import { BRAND_NAME } from "@/lib/brand";

function PremiumAiPaywall() {
  return (
    <CardContent className="py-10">
      <div className="flex flex-col items-center justify-center space-y-5 text-center">
        <div className="relative">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
            <Crown className="h-8 w-8" aria-hidden="true" />
          </div>
        </div>
        <div className="max-w-md space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            {BRAND_NAME} Pro Feature
          </p>
          <h2 className="text-xl font-bold text-card-foreground">
            Unlock AI Meal Photo Estimation
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Upload a meal photo, review and edit every detected ingredient, and
            log estimated calories and macros to your daily tracker.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/client/subscription">
            Upgrade to {BRAND_NAME} Pro
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </CardContent>
  );
}

interface MealLoggingSectionProps {
  activeTab: "manual" | "ai";
  setActiveTab: (tab: "manual" | "ai") => void;
  subscriptionLoading: boolean;
  isSubscriptionActive: boolean;
  mealType: MealType;
  setMealType: (val: MealType) => void;
  mealTypes: readonly MealType[];
  mealLabels: Record<MealType, string>;
  // AI props
  aiPreview?: string | null;
  aiFile: File | null;
  aiStatus?: AIJobUIStatus;
  aiLoading?: boolean;
  isCancellingAi?: boolean;
  aiStatusText?: string | null;
  queuePosition?: number;
  etaSeconds?: number;
  elapsedSeconds?: number;
  queueDelayWarning?: boolean;
  aiErrorMessage?: string | null;
  suggestManual?: boolean;
  hasPendingReview?: boolean;
  onResumeReview?: () => void;
  onAiFileChange: (file: File | null) => void;
  submitAiAnalysis: () => void;
  onCancelAiJob?: () => void;
  onResetAi?: () => void;
  onSwitchToManual?: () => void;
  // Manual props
  manualSubmitting: boolean;
  ingredientInput: string;
  setIngredientInput: (val: string) => void;
  massInput: string;
  setMassInput: (val: string) => void;
  ingredients: { name: string; mass_grams: number }[];
  addManualIngredient: () => void;
  removeManualIngredient: (index: number) => void;
  submitManualLog: (e: React.FormEvent) => void;
}

export default function MealLoggingSection({
  activeTab,
  setActiveTab,
  subscriptionLoading,
  isSubscriptionActive,
  mealType,
  setMealType,
  mealTypes,
  mealLabels,
  aiFile,
  aiStatus = "idle",
  aiLoading = false,
  isCancellingAi = false,
  aiStatusText = null,
  queuePosition = 0,
  etaSeconds = 0,
  elapsedSeconds = 0,
  queueDelayWarning = false,
  aiErrorMessage = null,
  suggestManual = false,
  hasPendingReview = false,
  onResumeReview,
  onAiFileChange,
  submitAiAnalysis,
  onCancelAiJob,
  onResetAi,
  onSwitchToManual,
  manualSubmitting,
  ingredientInput,
  setIngredientInput,
  massInput,
  setMassInput,
  ingredients,
  addManualIngredient,
  removeManualIngredient,
  submitManualLog,
}: MealLoggingSectionProps) {
  const isQueued = aiStatus === "queued";
  const isProcessing = aiStatus === "processing";
  const isUploading = aiStatus === "uploading" || aiStatus === "compressing";
  const isFailed = aiStatus === "failed" || aiStatus === "timed_out";
  const isInFlight = isQueued || isProcessing || isUploading;

  return (
    <div className="space-y-5">
      {/* Pending Scan Review Recovery Banner */}
      {hasPendingReview && onResumeReview ? (
        <div className="flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-foreground">
                AI meal scan ready for review
              </p>
              <p className="text-xs text-muted-foreground">
                Reopen your scan results to adjust portions and save or discard
                this meal.
              </p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={onResumeReview}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Resume Review
          </Button>
        </div>
      ) : null}

      {/* Accessible Tab Switcher */}
      <div
        role="tablist"
        aria-label="Meal logging method"
        className="inline-flex rounded-xl border border-border bg-card p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "manual"}
          onClick={() => setActiveTab("manual")}
          className={`flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === "manual"
              ? "bg-brand text-brand-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Salad className="h-4 w-4" aria-hidden="true" />
          Manual Entry
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ai"}
          onClick={() => setActiveTab("ai")}
          className={`flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeTab === "ai"
              ? "bg-brand text-brand-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          AI Photo Scan
        </button>
      </div>

      <Card className="shadow-sm">
        {activeTab === "ai" ? (
          subscriptionLoading ? (
            <CardContent className="flex justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-brand" />
            </CardContent>
          ) : !isSubscriptionActive ? (
            <PremiumAiPaywall />
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-card-foreground">
                  AI Meal Photo Estimation
                </CardTitle>
                <CardDescription>
                  Upload or paste a meal photo, then review detected ingredients
                  before saving.
                </CardDescription>
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3 py-2 text-xs font-medium text-warning-foreground">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    AI estimates are approximate — review and adjust weights
                    before saving.
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {isFailed ? (
                  <div className="space-y-5 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                      <XCircle className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-foreground">
                        {aiStatus === "timed_out"
                          ? "Analysis Timed Out"
                          : "Analysis Unsuccessful"}
                      </h3>
                      <p className="mx-auto max-w-md text-sm text-muted-foreground">
                        {aiErrorMessage ||
                          "We couldn't analyze this photo right now."}
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                      {suggestManual && onSwitchToManual ? (
                        <Button
                          type="button"
                          onClick={onSwitchToManual}
                          className="w-full sm:w-auto"
                        >
                          <Salad className="h-4 w-4" aria-hidden="true" />
                          Log Manually Instead
                        </Button>
                      ) : null}
                      {onResetAi ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={onResetAi}
                          className="w-full sm:w-auto"
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Try Another Photo
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : isInFlight ? (
                  <div className="space-y-5 rounded-xl border border-border bg-muted/30 p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <Loader2 className="h-7 w-7 animate-spin" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-bold text-foreground">
                        {isQueued
                          ? "Waiting in Queue..."
                          : isProcessing
                            ? "Analyzing Meal Photo..."
                            : "Preparing Image..."}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {isQueued
                          ? queuePosition > 0
                            ? `Position #${queuePosition} · Est. wait ~${etaSeconds || 3}s`
                            : "Next in line — starting analysis shortly..."
                          : isProcessing
                            ? "Detecting food items, estimating portions, and calculating macros..."
                            : "Optimizing image before upload..."}
                      </p>
                    </div>

                    {queueDelayWarning && isQueued ? (
                      <div className="mx-auto flex max-w-md items-center gap-2 rounded-lg border border-warning/30 bg-warning-bg p-3 text-xs text-warning-foreground">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Queue is experiencing brief delays. Your meal will be
                          analyzed shortly.
                        </span>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Elapsed: {elapsedSeconds}s
                      </span>
                      <span>·</span>
                      <span>Timeout limit: 180s</span>
                    </div>

                    {isQueued && onCancelAiJob ? (
                      <div className="pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onCancelAiJob}
                          isLoading={isCancellingAi}
                        >
                          Cancel Analysis
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex flex-col gap-5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="ai-meal-type"
                        className="block text-sm font-semibold text-foreground"
                      >
                        Meal Type
                      </label>
                      <Select
                        value={mealType}
                        onValueChange={(val) => setMealType(val as MealType)}
                      >
                        <SelectTrigger
                          id="ai-meal-type"
                          className="h-10 w-full bg-background"
                        >
                          <SelectValue placeholder="Select meal type" />
                        </SelectTrigger>
                        <SelectContent>
                          {mealTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {mealLabels[type]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <FileUploadDropzone
                      id="ai-meal-photo"
                      variant="card"
                      label="Meal Photo"
                      helperText="Upload, drag & drop, or paste a photo (JPG, PNG, or WebP up to 10 MB)."
                      maxSizeMB={10}
                      enablePaste
                      value={aiFile}
                      onChange={onAiFileChange}
                    />

                    <Button
                      type="button"
                      size="lg"
                      onClick={submitAiAnalysis}
                      disabled={!aiFile || aiLoading || isInFlight}
                      isLoading={aiLoading || isInFlight}
                      className="w-full"
                    >
                      {!(aiLoading || isInFlight) ? (
                        <Camera className="h-4 w-4" aria-hidden="true" />
                      ) : null}
                      {aiLoading || isInFlight
                        ? (aiStatusText ?? "Analyzing meal...")
                        : "Analyze Meal Photo"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </>
          )
        ) : (
          <>
            <CardHeader>
              <CardTitle className="text-card-foreground">
                Manual Meal Entry
              </CardTitle>
              <CardDescription>
                Add each ingredient with its gram weight to calculate calories
                and macros.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitManualLog} className="space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="manual-meal-type"
                    className="block text-sm font-semibold text-foreground"
                  >
                    Meal Type
                  </label>
                  <Select
                    value={mealType}
                    onValueChange={(val) => setMealType(val as MealType)}
                  >
                    <SelectTrigger
                      id="manual-meal-type"
                      className="h-10 w-full bg-background"
                    >
                      <SelectValue placeholder="Select meal type" />
                    </SelectTrigger>
                    <SelectContent>
                      {mealTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {mealLabels[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Add Ingredients
                  </span>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      aria-label="Ingredient name"
                      placeholder="Ingredient (e.g., Grilled chicken breast)"
                      value={ingredientInput}
                      onChange={(e) => setIngredientInput(e.target.value)}
                      className="flex-1"
                    />
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="1"
                        aria-label="Mass in grams"
                        placeholder="Grams"
                        value={massInput}
                        onChange={(e) => setMassInput(e.target.value)}
                        className="w-28"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addManualIngredient}
                        aria-label="Add ingredient"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                {ingredients.length > 0 ? (
                  <div className="space-y-2">
                    <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Meal Ingredients ({ingredients.length})
                    </span>
                    <div className="divide-y divide-border rounded-xl border border-border bg-card">
                      {ingredients.map((item, index) => (
                        <div
                          key={`${item.name}-${index}`}
                          className="flex items-center justify-between px-4 py-2.5"
                        >
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {item.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.mass_grams} g
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => removeManualIngredient(index)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  disabled={manualSubmitting || ingredients.length === 0}
                  isLoading={manualSubmitting}
                  className="w-full"
                >
                  {!manualSubmitting ? (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  Save Meal to Tracker
                </Button>
              </form>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
