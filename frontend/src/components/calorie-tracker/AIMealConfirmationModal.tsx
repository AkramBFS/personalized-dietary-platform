"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export interface EditablePrediction {
  id: string;
  label: string;
  mass_grams: string;
  calories?: number;
  kcalPerGram?: number;
  count?: number;
  confidence?: number;
}

interface AIMealConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDiscard?: () => void | Promise<void>;
  discarding?: boolean;
  segmentedImageUrl: string | null;
  estimatedNutrition: {
    calories: number;
    protein?: number;
    carbs?: number;
    fats?: number;
  } | null;
  editableItems: EditablePrediction[];
  onItemChange: (
    id: string,
    field: "label" | "mass_grams",
    value: string,
  ) => void;
  onRemoveItem: (id: string) => void;
  onAddItem: () => void;
  onSave: () => void;
  confirmingAi: boolean;
}

export default function AIMealConfirmationModal({
  isOpen,
  onClose,
  onDiscard,
  discarding = false,
  segmentedImageUrl,
  estimatedNutrition,
  editableItems,
  onItemChange,
  onRemoveItem,
  onAddItem,
  onSave,
  confirmingAi,
}: AIMealConfirmationModalProps) {
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open && !confirmingAi && !discarding) onClose();
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-brand" aria-hidden="true" />
              Confirm Meal Details
            </DialogTitle>
            <DialogDescription>
              Review detected ingredients and adjust gram weights before saving
              to your daily log.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {segmentedImageUrl ? (
              <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                <img
                  src={segmentedImageUrl}
                  alt="AI segmented meal"
                  className="max-h-64 w-full object-contain"
                />
              </div>
            ) : null}

            <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-bg p-3.5 text-sm text-warning-foreground">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                AI estimates are approximate and may vary by preparation method.
                Review and adjust items before saving.
              </p>
            </div>

            {estimatedNutrition ? (
              <div className="space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  Estimated Nutrition Preview
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-brand/25 bg-brand/10 p-3 text-center">
                    <p className="text-[11px] font-semibold uppercase text-brand">
                      Calories
                    </p>
                    <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                      {estimatedNutrition.calories.toFixed(0)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">kcal</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Protein
                    </p>
                    <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                      {estimatedNutrition.protein?.toFixed(1) ?? "0.0"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">grams</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Carbs
                    </p>
                    <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                      {estimatedNutrition.carbs?.toFixed(1) ?? "0.0"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">grams</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Fats
                    </p>
                    <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                      {estimatedNutrition.fats?.toFixed(1) ?? "0.0"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">grams</p>
                  </div>
                </div>
              </div>
            ) : null}

            {editableItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No AI items were detected. Add ingredients manually before
                saving.
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Detected Ingredients ({editableItems.length})
                </h3>
                {editableItems.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                          {item.count ?? 1}x
                        </span>
                        {item.confidence !== undefined ? (
                          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {Math.round(item.confidence * 100)}% match
                          </span>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onRemoveItem(item.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${item.label}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                      <div className="min-w-[140px] flex-1 space-y-1">
                        <label
                          htmlFor={`ai-item-label-${item.id}`}
                          className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                        >
                          Food Item
                        </label>
                        <Input
                          id={`ai-item-label-${item.id}`}
                          value={item.label}
                          onChange={(event) =>
                            onItemChange(item.id, "label", event.target.value)
                          }
                        />
                      </div>
                      <div className="w-28 space-y-1">
                        <label
                          htmlFor={`ai-item-mass-${item.id}`}
                          className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                        >
                          Mass (g)
                        </label>
                        <Input
                          id={`ai-item-mass-${item.id}`}
                          type="number"
                          min="0"
                          step="1"
                          value={item.mass_grams}
                          onChange={(event) =>
                            onItemChange(
                              item.id,
                              "mass_grams",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                      {item.calories !== undefined ? (
                        <div className="pb-2 text-right text-sm font-semibold tabular-nums text-foreground">
                          {item.calories.toFixed(0)} kcal
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button
              type="button"
              onClick={onAddItem}
              variant="outline"
              className="w-full border-dashed"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Ingredient
            </Button>
          </div>

          <DialogFooter className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onDiscard ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDiscardOpen(true)}
                  disabled={confirmingAi || discarding}
                  className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 sm:w-auto"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Discard Scan
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={confirmingAi || discarding}
              >
                Close for Now
              </Button>
              <Button
                type="button"
                onClick={onSave}
                disabled={confirmingAi || discarding}
                isLoading={confirmingAi}
              >
                {!confirmingAi ? (
                  <Send className="h-4 w-4" aria-hidden="true" />
                ) : null}
                Save Meal to Tracker
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard AI meal analysis?"
        description="This permanently discards the current meal scan so you can upload a new photo."
        confirmLabel="Discard Scan"
        variant="destructive"
        isLoading={discarding}
        onConfirm={async () => {
          if (onDiscard) {
            await onDiscard();
          }
          setConfirmDiscardOpen(false);
        }}
      />
    </>
  );
}
