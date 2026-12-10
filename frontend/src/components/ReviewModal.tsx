"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, MessageSquare, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { submitReview } from "@/lib/client/service";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "meal-plan" | "consultation";
  id: number;
  title: string;
  nutritionistId?: number;
  onSuccess?: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: "Disappointing",
  2: "Needs Improvement",
  3: "Satisfactory",
  4: "Very Good",
  5: "Exceptional!",
};

export default function ReviewModal({
  isOpen,
  onClose,
  type,
  id,
  title,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, []);

  const handleClose = () => {
    clearTimer();
    setIsSubmitted(false);
    setRating(5);
    setHoveredRating(0);
    setComment("");
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      toast.error("Please select a star rating.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitReview({
        item_type: type === "meal-plan" ? "plan" : "consultation",
        item_id: id,
        rating,
        comment: comment.trim() || undefined,
      });

      toast.success("Thank you! Your review has been submitted.");
      onSuccess?.();
      setIsSubmitted(true);
      clearTimer();
      autoCloseTimerRef.current = setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (error) {
      console.error("Review submission failed", error);
      toast.error(
        "Failed to submit review. You may have already reviewed this service.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeRating = hoveredRating || rating;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) handleClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {!isSubmitted ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-brand">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <DialogTitle>Share Your Feedback</DialogTitle>
                  <DialogDescription className="truncate">
                    {title}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6 pt-2">
              <div className="space-y-3 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  How was your experience?
                </p>
                <div
                  className="flex justify-center gap-2"
                  role="radiogroup"
                  aria-label="Star rating"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`Rate ${star} out of 5 stars`}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => setRating(star)}
                      className="rounded-md p-1 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Star
                        className={`h-9 w-9 transition-colors ${
                          activeRating >= star
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/30"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                  {RATING_LABELS[activeRating]}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
                >
                  Written Feedback (optional)
                </label>
                <Textarea
                  id="review-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what worked well or what could be improved..."
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={isSubmitting}>
                  Submit Review
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-bg text-success">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <DialogHeader className="items-center text-center">
              <DialogTitle className="text-xl">Review Submitted!</DialogTitle>
              <DialogDescription>
                Thank you for sharing your feedback with the SVMB community.
              </DialogDescription>
            </DialogHeader>
            <Button onClick={handleClose} className="w-full">
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
