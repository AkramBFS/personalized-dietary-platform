"use client";

import React, { useEffect, useState } from "react";
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link as LinkIcon,
  Loader2,
  StickyNote,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  addNutritionistPatientNote,
  getNutritionistPatientProfile,
  patchConsultationStatus,
  patchConsultationZoomLink,
  type NutritionistConsultation,
  type NutritionistPatientProfile,
} from "@/lib/nutritionist";
import {
  formatDate,
  formatSnakeLabel,
  formatTimeString,
} from "@/lib/formatters";

export function getConsultationStatusLabel(
  status: NutritionistConsultation["status"],
): string {
  switch (status) {
    case "scheduled":
      return "Scheduled";
    case "notified":
      return "Link Sent";
    case "finished":
      return "Completed";
    case "cancelled":
      return "Cancelled";
  }
}

export function getConsultationStatusTone(
  status: NutritionistConsultation["status"],
): "info" | "warning" | "success" | "danger" {
  switch (status) {
    case "scheduled":
      return "info";
    case "notified":
      return "warning";
    case "finished":
      return "success";
    case "cancelled":
      return "danger";
  }
}

function isValidMeetingUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

interface ConsultationDetailDialogProps {
  consultation: NutritionistConsultation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConsultationUpdated: (updated: NutritionistConsultation) => void;
  showPatientContext?: boolean;
}

export function ConsultationDetailDialog({
  consultation,
  open,
  onOpenChange,
  onConsultationUpdated,
  showPatientContext = true,
}: ConsultationDetailDialogProps) {
  const [zoomLink, setZoomLink] = useState("");
  const [zoomError, setZoomError] = useState<string | null>(null);
  const [isSavingZoom, setIsSavingZoom] = useState(false);

  const [patientProfile, setPatientProfile] =
    useState<NutritionistPatientProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [noteInput, setNoteInput] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [pendingStatusAction, setPendingStatusAction] = useState<
    "finished" | "cancelled" | null
  >(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!open || !consultation) {
      setZoomError(null);
      setNoteInput("");
      setPendingStatusAction(null);
      return;
    }

    setZoomLink(consultation.zoom_link ?? "");
    setZoomError(null);

    if (!showPatientContext || !consultation.client_id) {
      setPatientProfile(null);
      setProfileError(null);
      return;
    }

    let cancelled = false;
    setIsLoadingProfile(true);
    setProfileError(null);

    getNutritionistPatientProfile(consultation.client_id)
      .then((profile) => {
        if (!cancelled) setPatientProfile(profile);
      })
      .catch(() => {
        if (!cancelled) {
          setPatientProfile(null);
          setProfileError("Could not load patient clinical profile.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, consultation, showPatientContext]);

  if (!consultation) return null;

  const isClosed =
    consultation.status === "finished" || consultation.status === "cancelled";

  const handleSaveZoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = zoomLink.trim();
    if (!trimmed) {
      setZoomError("Please enter a meeting link before saving.");
      return;
    }
    if (!isValidMeetingUrl(trimmed)) {
      setZoomError("Enter a valid meeting URL starting with https:// or http://.");
      return;
    }

    setZoomError(null);
    setIsSavingZoom(true);
    try {
      await patchConsultationZoomLink(consultation.id, trimmed);
      let nextStatus = consultation.status;
      if (consultation.status === "scheduled") {
        await patchConsultationStatus(consultation.id, "notified");
        nextStatus = "notified";
      }
      const updated: NutritionistConsultation = {
        ...consultation,
        zoom_link: trimmed,
        status: nextStatus,
      };
      onConsultationUpdated(updated);
      toast.success("Meeting link saved and shared with the client.");
    } catch {
      toast.error("Could not save the meeting link. Please try again.");
    } finally {
      setIsSavingZoom(false);
    }
  };

  const handleSaveNote = async () => {
    const trimmed = noteInput.trim();
    if (!trimmed || !consultation.client_id) return;
    setIsSavingNote(true);
    try {
      await addNutritionistPatientNote(consultation.client_id, {
        note_content: trimmed,
      });
      setPatientProfile((prev) =>
        prev ? { ...prev, notes: [trimmed, ...prev.notes] } : prev,
      );
      setNoteInput("");
      toast.success("Clinical note saved.");
    } catch {
      toast.error("Could not save clinical note. Please try again.");
    } finally {
      setIsSavingNote(false);
    }
  };

  const confirmStatusUpdate = async () => {
    if (!pendingStatusAction) return;
    setIsUpdatingStatus(true);
    try {
      await patchConsultationStatus(consultation.id, pendingStatusAction);
      const updated: NutritionistConsultation = {
        ...consultation,
        status: pendingStatusAction,
      };
      onConsultationUpdated(updated);
      toast.success(
        pendingStatusAction === "finished"
          ? "Consultation marked as completed."
          : "Consultation cancelled.",
      );
      setPendingStatusAction(null);
    } catch {
      toast.error("Could not update consultation status. Please try again.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <div className="flex items-start gap-3.5 pr-6">
              <Avatar className="h-11 w-11 border border-border">
                <AvatarFallback className="bg-brand/10 font-semibold text-brand">
                  {(consultation.client_username || "P").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="truncate">
                    {consultation.client_username || "Client Consultation"}
                  </DialogTitle>
                  <StatusBadge
                    status={consultation.status}
                    label={getConsultationStatusLabel(consultation.status)}
                    tone={getConsultationStatusTone(consultation.status)}
                  />
                </div>
                <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDate(consultation.appointment_date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatTimeString(consultation.start_time)} –{" "}
                    {formatTimeString(consultation.end_time)}
                  </span>
                  {consultation.consultation_type ? (
                    <span>{formatSnakeLabel(consultation.consultation_type)}</span>
                  ) : null}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-6 pt-2">
            {/* Meeting Link Section */}
            <form
              onSubmit={handleSaveZoom}
              className="space-y-3 rounded-xl border border-border bg-muted/30 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="consultation-meeting-link" className="font-semibold">
                  Video Meeting Link
                </Label>
                {consultation.zoom_link &&
                isValidMeetingUrl(consultation.zoom_link) ? (
                  <Button asChild size="sm" variant="outline">
                    <a
                      href={consultation.zoom_link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      Join Meeting
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </div>

              <p className="text-xs text-muted-foreground">
                Saving a link shares it directly with the client and notifies them
                by email.
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <LinkIcon
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="consultation-meeting-link"
                    type="url"
                    value={zoomLink}
                    onChange={(e) => {
                      setZoomLink(e.target.value);
                      if (zoomError) setZoomError(null);
                    }}
                    placeholder="https://zoom.us/j/..."
                    className="pl-9"
                    disabled={isClosed}
                    aria-invalid={Boolean(zoomError)}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isClosed || isSavingZoom}
                  isLoading={isSavingZoom}
                  className="shrink-0"
                >
                  Save &amp; Notify Client
                </Button>
              </div>
              {zoomError ? (
                <p className="text-xs font-medium text-destructive" role="alert">
                  {zoomError}
                </p>
              ) : null}

              {/* Status Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isClosed}
                  onClick={() => setPendingStatusAction("finished")}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Completed
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isClosed}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setPendingStatusAction("cancelled")}
                >
                  <Ban className="h-4 w-4" aria-hidden="true" />
                  Cancel Appointment
                </Button>
              </div>
            </form>

            {/* Patient Clinical Snapshot & Notes */}
            {showPatientContext ? (
              <div className="space-y-4">
                {isLoadingProfile ? (
                  <div className="space-y-3 rounded-xl border border-border p-4">
                    <Skeleton className="h-4 w-40" />
                    <div className="grid grid-cols-3 gap-2">
                      <Skeleton className="h-14 w-full" />
                      <Skeleton className="h-14 w-full" />
                      <Skeleton className="h-14 w-full" />
                    </div>
                  </div>
                ) : profileError ? (
                  <p className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                    {profileError}
                  </p>
                ) : patientProfile ? (
                  <>
                    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                      <h4 className="text-sm font-semibold text-foreground">
                        Patient Clinical Summary
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            BMI / BMR
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground">
                            {patientProfile.bmi || "—"} /{" "}
                            {patientProfile.bmr
                              ? `${Math.round(patientProfile.bmr)} kcal`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Current Weight
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground">
                            {patientProfile.progress.current_weight
                              ? `${patientProfile.progress.current_weight} kg`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Goal Weight
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground">
                            {patientProfile.progress.goal_weight
                              ? `${patientProfile.progress.goal_weight} kg`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Adherence
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-foreground">
                            {patientProfile.progress.adherence_score}%
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="font-medium text-foreground">Goal: </span>
                          <span className="text-muted-foreground">
                            {patientProfile.goal_name || "Not specified"}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-foreground">
                            Medical History &amp; Allergies:{" "}
                          </span>
                          <span className="text-muted-foreground">
                            {patientProfile.health_history || "None recorded"}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Notes Composer + Full Scrollable History */}
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label
                          htmlFor="consultation-clinical-note"
                          className="flex items-center gap-1.5 text-sm font-semibold"
                        >
                          <StickyNote className="h-4 w-4 text-brand" aria-hidden="true" />
                          Clinical Follow-Up Notes
                        </Label>
                        <Textarea
                          id="consultation-clinical-note"
                          rows={3}
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder="Record dietary adjustments, symptoms, or follow-up recommendations..."
                        />
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleSaveNote}
                            disabled={isSavingNote || !noteInput.trim()}
                            isLoading={isSavingNote}
                          >
                            {isSavingNote ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              "Save Note"
                            )}
                          </Button>
                        </div>
                      </div>

                      {patientProfile.notes.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Saved Notes ({patientProfile.notes.length})
                          </p>
                          <div
                            className="max-h-52 space-y-2 overflow-y-auto pr-1"
                            data-lenis-prevent
                          >
                            {patientProfile.notes.map((note, index) => (
                              <div
                                key={`${index}-${note.slice(0, 24)}`}
                                className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground"
                              >
                                {note}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingStatusAction !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isUpdatingStatus) setPendingStatusAction(null);
        }}
        title={
          pendingStatusAction === "finished"
            ? "Mark consultation as completed?"
            : "Cancel this appointment?"
        }
        description={
          pendingStatusAction === "finished"
            ? `Confirm that your session with ${consultation.client_username || "this client"} is finished.`
            : `Are you sure you want to cancel the appointment with ${consultation.client_username || "this client"}? This action cannot be undone.`
        }
        confirmLabel={
          pendingStatusAction === "finished"
            ? "Mark Completed"
            : "Cancel Appointment"
        }
        variant={pendingStatusAction === "cancelled" ? "destructive" : "default"}
        isLoading={isUpdatingStatus}
        onConfirm={() => void confirmStatusUpdate()}
      />
    </>
  );
}
