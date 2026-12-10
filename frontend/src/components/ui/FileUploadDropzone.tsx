"use client";

import * as React from "react";
import {
  Camera,
  FileText,
  ImagePlus,
  Paperclip,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";

export interface FileUploadDropzoneProps {
  id?: string;
  label?: string;
  helperText?: string;
  variant?: "card" | "avatar" | "inline";
  accept?: string;
  allowedMimeTypes?: string[];
  maxSizeMB?: number;
  value?: File | null;
  existingPreviewUrl?: string | null;
  existingFileName?: string | null;
  onChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
  disabled?: boolean;
  error?: string | null;
  progress?: number | null;
  enablePaste?: boolean;
  className?: string;
  removeAriaLabel?: string;
  buttonText?: string;
}

const DEFAULT_IMAGE_MIMES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

function isPdfFile(file: File | null, url?: string | null): boolean {
  if (file) {
    return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  }
  return Boolean(url && url.toLowerCase().endsWith(".pdf"));
}

function formatAcceptedLabels(accept: string): string {
  const parts: string[] = [];
  const lower = accept.toLowerCase();
  if (lower.includes("jpeg") || lower.includes("jpg") || lower.includes("image/*")) {
    parts.push("JPG");
  }
  if (lower.includes("png") || lower.includes("image/*")) {
    parts.push("PNG");
  }
  if (lower.includes("webp") || lower.includes("image/*")) {
    parts.push("WebP");
  }
  if (lower.includes("pdf")) {
    parts.push("PDF");
  }
  return parts.length > 0 ? parts.join(", ") : "Supported files";
}

export function FileUploadDropzone({
  id,
  label,
  helperText,
  variant = "card",
  accept = "image/jpeg,image/png,image/webp",
  allowedMimeTypes,
  maxSizeMB = 5,
  value = null,
  existingPreviewUrl = null,
  existingFileName = null,
  onChange,
  onRemoveExisting,
  disabled = false,
  error: externalError = null,
  progress = null,
  enablePaste = false,
  className,
  removeAriaLabel = "Remove image",
  buttonText,
}: FileUploadDropzoneProps) {
  const generatedId = React.useId();
  const inputId = id ?? `file-upload-${generatedId}`;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = React.useState<string>("");
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);

  const acceptedTypes = React.useMemo(() => {
    if (allowedMimeTypes && allowedMimeTypes.length > 0) return allowedMimeTypes;
    const lower = accept.toLowerCase();
    const list: string[] = [];
    if (lower.includes("image/*")) {
      list.push(...DEFAULT_IMAGE_MIMES);
    } else {
      if (lower.includes("jpeg") || lower.includes("jpg")) list.push("image/jpeg", "image/jpg");
      if (lower.includes("png")) list.push("image/png");
      if (lower.includes("webp")) list.push("image/webp");
    }
    if (lower.includes("pdf")) {
      list.push("application/pdf");
    }
    return list.length > 0 ? list : DEFAULT_IMAGE_MIMES;
  }, [accept, allowedMimeTypes]);

  // Create and cleanly revoke ObjectURL whenever selected File changes
  React.useEffect(() => {
    if (!value || isPdfFile(value)) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [value]);

  // Prevent browser default navigation when files are dropped anywhere on the window while mounted
  React.useEffect(() => {
    if (disabled) return;
    const preventWindowDrop = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
      }
    };
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
    };
  }, [disabled]);

  const validateAndSelect = React.useCallback(
    (file: File | null) => {
      setLocalError(null);
      if (!file) return;

      if (file.size === 0) {
        const msg = "The selected file is empty. Please choose a valid file.";
        setLocalError(msg);
        setStatusAnnouncement(msg);
        if (inputRef.current) inputRef.current.value = "";
        return;
      }

      const maxBytes = maxSizeMB * 1024 * 1024;
      if (file.size > maxBytes) {
        const msg = `File is too large (${formatFileSize(file.size)}). Maximum allowed size is ${maxSizeMB} MB.`;
        setLocalError(msg);
        setStatusAnnouncement(msg);
        if (inputRef.current) inputRef.current.value = "";
        return;
      }

      const mime = file.type.toLowerCase();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const mimeMatches =
        acceptedTypes.includes(mime) ||
        (acceptedTypes.includes("application/pdf") && ext === "pdf") ||
        (acceptedTypes.includes("image/jpeg") && (ext === "jpg" || ext === "jpeg")) ||
        (acceptedTypes.includes("image/png") && ext === "png") ||
        (acceptedTypes.includes("image/webp") && ext === "webp");

      if (!mimeMatches) {
        const msg = `Unsupported file type. Accepted formats: ${formatAcceptedLabels(accept)}.`;
        setLocalError(msg);
        setStatusAnnouncement(msg);
        if (inputRef.current) inputRef.current.value = "";
        return;
      }

      onChange(file);
      setStatusAnnouncement(`Selected ${file.name} (${formatFileSize(file.size)}).`);
    },
    [accept, acceptedTypes, maxSizeMB, onChange]
  );

  // Optional clipboard paste support (e.g. Calorie Tracker, Community)
  React.useEffect(() => {
    if (!enablePaste || disabled) return;
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.kind === "file") {
          const pasted = item.getAsFile();
          if (pasted) {
            validateAndSelect(pasted);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enablePaste, disabled, validateAndSelect]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    validateAndSelect(file);
  };

  const handleClear = () => {
    setLocalError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    if (value) {
      onChange(null);
      setStatusAnnouncement("Selected file removed.");
    } else if (existingPreviewUrl && onRemoveExisting) {
      onRemoveExisting();
      setStatusAnnouncement("Existing file removed.");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer?.files?.[0] ?? null;
    validateAndSelect(droppedFile);
  };

  const displayError = localError || externalError;
  const activePreviewUrl = objectUrl || (!value ? existingPreviewUrl : null);
  const activeIsPdf = isPdfFile(value, !value ? existingPreviewUrl : null);
  const hasSelection = Boolean(value || existingPreviewUrl);
  const acceptedSummary = `${formatAcceptedLabels(accept)} up to ${maxSizeMB} MB`;
  const describedBy = [helperText ? helperId : null, displayError ? errorId : null]
    .filter(Boolean)
    .join(" ");

  const hiddenInput = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept={accept}
      disabled={disabled}
      onChange={handleInputChange}
      aria-describedby={describedBy || undefined}
      aria-invalid={Boolean(displayError) || undefined}
      className="sr-only"
    />
  );

  // VARIANT 1: INLINE (Community post composer, compact attachment bar)
  if (variant === "inline") {
    return (
      <div className={cn("space-y-2.5", className)}>
        {hiddenInput}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg transition-colors",
            isDragging && "bg-accent/60 p-2 ring-2 ring-primary/40"
          )}
        >
          <label
            htmlFor={inputId}
            className={cn(
              "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-within:ring-2 focus-within:ring-ring",
              disabled && "pointer-events-none opacity-50"
            )}
          >
            <Paperclip className="size-4 text-primary" aria-hidden="true" />
            <span>{buttonText || (hasSelection ? "Change image" : "Attach image")}</span>
          </label>
          <span id={helperId} className="text-xs text-muted-foreground">
            {helperText || `${acceptedSummary} — click or drag & drop`}
          </span>
        </div>

        {activePreviewUrl && (
          <div className="relative inline-flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2 pr-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePreviewUrl}
              alt="Selected upload preview"
              className="size-16 rounded-md object-cover border border-border"
            />
            <div className="min-w-0">
              <p className="truncate max-w-[200px] text-sm font-medium text-foreground">
                {value?.name || existingFileName || "Attached image"}
              </p>
              {value && (
                <p className="text-xs text-muted-foreground">{formatFileSize(value.size)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              aria-label={removeAriaLabel}
              className="absolute top-1.5 right-1.5 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {displayError && (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {displayError}
          </p>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {statusAnnouncement}
        </span>
      </div>
    );
  }

  // VARIANT 2: AVATAR (Profile pages, Registration avatar)
  if (variant === "avatar") {
    return (
      <div className={cn("space-y-2.5", className)}>
        {label && (
          <span className="block text-sm font-medium text-foreground">{label}</span>
        )}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-dashed p-4 transition-colors",
            isDragging
              ? "border-primary bg-accent/50"
              : "border-border bg-muted/20",
            displayError && "border-destructive"
          )}
        >
          {hiddenInput}
          <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-2 border-border bg-muted flex items-center justify-center">
            {activePreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePreviewUrl}
                alt="Profile photo preview"
                className="size-full object-cover"
              />
            ) : (
              <Camera className="size-7 text-muted-foreground" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                <ImagePlus className="size-4" aria-hidden="true" />
                {hasSelection ? "Change photo" : "Upload photo"}
              </Button>
              {hasSelection && (value || onRemoveExisting) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={handleClear}
                  aria-label={removeAriaLabel}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove
                </Button>
              )}
            </div>
            {value && (
              <p className="text-xs font-medium text-foreground truncate">
                {value.name} ({formatFileSize(value.size)})
              </p>
            )}
            <p id={helperId} className="text-xs text-muted-foreground">
              {helperText || `${acceptedSummary}. Drag and drop or choose a file.`}
            </p>
          </div>
        </div>

        {displayError && (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {displayError}
          </p>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {statusAnnouncement}
        </span>
      </div>
    );
  }

  // VARIANT 3: CARD (AI Meal Photo, Plan Cover Image, Certification PDF/Image)
  return (
    <div className={cn("space-y-2", className)}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-xl border-2 border-dashed transition-colors focus-within:ring-2 focus-within:ring-ring",
          isDragging
            ? "border-primary bg-accent/60"
            : displayError
            ? "border-destructive bg-destructive/5"
            : "border-border bg-muted/20 hover:border-primary/60",
          disabled && "pointer-events-none opacity-60"
        )}
      >
        {hiddenInput}

        {hasSelection ? (
          <div className="p-4 space-y-3">
            {activeIsPdf ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="size-6" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {value?.name || existingFileName || "Certification Document (PDF)"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {value ? `PDF document · ${formatFileSize(value.size)}` : "Uploaded PDF"}
                  </p>
                </div>
              </div>
            ) : activePreviewUrl ? (
              <div className="relative overflow-hidden rounded-lg border border-border bg-muted/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePreviewUrl}
                  alt="Selected file preview"
                  className="max-h-64 w-full object-contain bg-muted/30"
                />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 text-xs text-muted-foreground">
                {value ? (
                  <span className="font-medium text-foreground">
                    {value.name} ({formatFileSize(value.size)})
                  </span>
                ) : (
                  <span>{existingFileName || "Current file"}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={() => inputRef.current?.click()}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Replace
                </Button>
                {(value || onRemoveExisting) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onClick={handleClear}
                    aria-label={removeAriaLabel}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center justify-center gap-3 px-6 py-8 text-center"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <UploadCloud className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {isDragging
                  ? "Drop your file here"
                  : buttonText || "Click to upload or drag and drop"}
              </p>
              <p id={helperId} className="text-xs text-muted-foreground">
                {helperText || acceptedSummary}
                {enablePaste ? " · You can also paste an image from clipboard" : ""}
              </p>
            </div>
          </label>
        )}

        {typeof progress === "number" && progress >= 0 && progress <= 100 && (
          <div className="px-4 pb-4 space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Uploading…</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-progress-track"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {displayError && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {displayError}
        </p>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {statusAnnouncement}
      </span>
    </div>
  );
}
