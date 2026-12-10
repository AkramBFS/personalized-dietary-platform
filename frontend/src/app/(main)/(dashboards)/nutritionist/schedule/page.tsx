"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  Settings2,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  ConsultationDetailDialog,
  getConsultationStatusLabel,
  getConsultationStatusTone,
} from "@/components/nutritionist/ConsultationDetailDialog";
import {
  addNutritionistHoliday,
  deleteNutritionistHoliday,
  getNutritionistConsultations,
  getNutritionistSchedule,
  putNutritionistAvailability,
  type AvailabilitySlotPayload,
  type NutritionistConsultation,
} from "@/lib/nutritionist";
import { formatDate, formatTimeString } from "@/lib/formatters";

interface AvailabilitySlot {
  dayOfWeek: number; // 0=Sun .. 6=Sat
  startTime: string;
  endTime: string;
}

interface Holiday {
  id: number;
  date: string; // YYYY-MM-DD
}

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WORK_HOURS = Array.from({ length: 11 }, (_, i) => i + 8); // 8:00..18:00

function formatIsoDateLocal(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekDates(weekOffset: number): { date: Date; iso: string; dayIdx: number }[] {
  const now = new Date();
  const sunday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - now.getDay() + weekOffset * 7,
  );
  return Array.from({ length: 7 }, (_, dayIdx) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + dayIdx);
    return { date: d, iso: formatIsoDateLocal(d), dayIdx };
  });
}

function getTopPosition(time: string): number {
  const [hours = 8, mins = 0] = time.split(":").map(Number);
  const relativeHour = hours + mins / 60 - 8;
  return Math.max(0, relativeHour * 64);
}

function getBlockHeight(start: string, end: string): number {
  return Math.max(36, getTopPosition(end) - getTopPosition(start));
}

function getCalendarBlockClasses(status: NutritionistConsultation["status"]): string {
  switch (status) {
    case "scheduled":
      return "border-brand/30 bg-brand/10 text-foreground hover:border-brand";
    case "notified":
      return "border-warning/35 bg-warning/15 text-foreground hover:border-warning";
    case "finished":
      return "border-success/35 bg-success/15 text-foreground hover:border-success";
    case "cancelled":
      return "border-destructive/30 bg-destructive/10 text-destructive line-through opacity-75 hover:border-destructive";
  }
}

function SchedulePageInner() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("calendar");
  const [consultations, setConsultations] = useState<NutritionistConsultation[]>(
    [],
  );
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [weekOffset, setWeekOffset] = useState(0);
  const [mobileDayIdx, setMobileDayIdx] = useState<number>(() =>
    new Date().getDay(),
  );

  const [selectedConsultation, setSelectedConsultation] =
    useState<NutritionistConsultation | null>(null);

  const [isSavingAvailability, setIsSavingAvailability] = useState(false);
  const [hasSavedAvailability, setHasSavedAvailability] = useState(false);

  const [holidayDateInput, setHolidayDateInput] = useState("");
  const [isAddingHoliday, setIsAddingHoliday] = useState(false);
  const [holidayToDelete, setHolidayToDelete] = useState<Holiday | null>(null);
  const [isDeletingHoliday, setIsDeletingHoliday] = useState(false);

  const todayIso = useMemo(() => formatIsoDateLocal(new Date()), []);
  const weekDays = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  const weekRangeLabel = useMemo(() => {
    const first = weekDays[0]?.date;
    const last = weekDays[6]?.date;
    if (!first || !last) return "";
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${fmt(first)} – ${fmt(last)}, ${last.getFullYear()}`;
  }, [weekDays]);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (requestedTab === "availability" || requestedTab === "calendar") {
      setActiveTab(requestedTab);
    }
  }, [searchParams]);

  const loadScheduleData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [scheduleData, consultationsData] = await Promise.all([
        getNutritionistSchedule(),
        getNutritionistConsultations(),
      ]);

      setAvailability(
        Array.isArray(scheduleData.availability)
          ? scheduleData.availability.map((slot) => ({
              dayOfWeek: slot.day_of_week,
              startTime: slot.start_time.slice(0, 5),
              endTime: slot.end_time.slice(0, 5),
            }))
          : [],
      );

      setHolidays(
        Array.isArray(scheduleData.holidays)
          ? scheduleData.holidays.map((h) => ({
              id: h.id,
              date: h.holiday_date,
            }))
          : [],
      );

      setConsultations(
        Array.isArray(consultationsData) ? consultationsData : [],
      );
    } catch {
      setError("We couldn't load your schedule right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadScheduleData();
  }, [loadScheduleData]);

  const handleConsultationUpdated = (updated: NutritionistConsultation) => {
    setConsultations((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c)),
    );
    setSelectedConsultation(updated);
  };

  const toggleDayAvailability = (dayIdx: number) => {
    setAvailability((prev) => {
      if (prev.some((a) => a.dayOfWeek === dayIdx)) {
        return prev.filter((a) => a.dayOfWeek !== dayIdx);
      }
      return [
        ...prev,
        { dayOfWeek: dayIdx, startTime: "09:00", endTime: "17:00" },
      ];
    });
  };

  const handleAvailabilityChange = (
    dayIdx: number,
    field: "startTime" | "endTime",
    value: string,
  ) => {
    setAvailability((prev) =>
      prev.map((a) => (a.dayOfWeek === dayIdx ? { ...a, [field]: value } : a)),
    );
  };

  const handleSaveAvailability = async () => {
    for (const slot of availability) {
      if (!slot.startTime || !slot.endTime || slot.startTime >= slot.endTime) {
        toast.error(
          `On ${DAYS_OF_WEEK[slot.dayOfWeek]}, end time must be later than start time.`,
        );
        return;
      }
    }

    setIsSavingAvailability(true);
    try {
      const payload: AvailabilitySlotPayload[] = availability.map((slot) => ({
        day_of_week: slot.dayOfWeek,
        start_time: slot.startTime,
        end_time: slot.endTime,
      }));
      await putNutritionistAvailability(payload);
      toast.success("Weekly availability saved.");
      setHasSavedAvailability(true);
      window.setTimeout(() => setHasSavedAvailability(false), 2000);
    } catch {
      toast.error("Could not save availability. Please try again.");
    } finally {
      setIsSavingAvailability(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDateInput) return;
    if (holidayDateInput < todayIso) {
      toast.error("Please choose today or a future date to block.");
      return;
    }
    if (holidays.some((h) => h.date === holidayDateInput)) {
      toast.error("That date is already blocked.");
      return;
    }

    setIsAddingHoliday(true);
    try {
      const created = await addNutritionistHoliday(holidayDateInput);
      setHolidays((prev) =>
        [...prev, { id: created.id, date: created.holiday_date }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      );
      toast.success("Date blocked on your calendar.");
      setHolidayDateInput("");
    } catch {
      toast.error("Could not block that date. Please try again.");
    } finally {
      setIsAddingHoliday(false);
    }
  };

  const confirmRemoveHoliday = async () => {
    if (!holidayToDelete) return;
    setIsDeletingHoliday(true);
    try {
      await deleteNutritionistHoliday(holidayToDelete.id);
      setHolidays((prev) => prev.filter((h) => h.id !== holidayToDelete.id));
      toast.success("Blocked date removed.");
      setHolidayToDelete(null);
    } catch {
      toast.error("Could not remove blocked date. Please try again.");
    } finally {
      setIsDeletingHoliday(false);
    }
  };

  const selectedMobileDay = weekDays[mobileDayIdx] ?? weekDays[0];
  const mobileDayConsultations = useMemo(() => {
    if (!selectedMobileDay) return [];
    return consultations
      .filter((c) => c.appointment_date === selectedMobileDay.iso)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [consultations, selectedMobileDay]);

  const mobileDayAvailability = useMemo(
    () =>
      selectedMobileDay
        ? availability.find((a) => a.dayOfWeek === selectedMobileDay.dayIdx)
        : undefined,
    [availability, selectedMobileDay],
  );

  const mobileDayIsHoliday = useMemo(
    () =>
      selectedMobileDay
        ? holidays.some((h) => h.date === selectedMobileDay.iso)
        : false,
    [holidays, selectedMobileDay],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl py-8">
        <ErrorState
          title="Could not load schedule"
          message={error}
          onRetry={() => void loadScheduleData()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <PageHeader
        title="Schedule Management"
        description="Review weekly appointments, update working hours, and block time off."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="calendar">
            <CalendarIcon className="mr-2 h-4 w-4" aria-hidden="true" />
            Weekly Calendar
          </TabsTrigger>
          <TabsTrigger value="availability">
            <Settings2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Availability &amp; Holidays
          </TabsTrigger>
        </TabsList>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="mt-0 space-y-4">
          {/* Week Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </Button>
              <Button
                type="button"
                variant={weekOffset === 0 ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  setWeekOffset(0);
                  setMobileDayIdx(new Date().getDay());
                }}
              >
                This Week
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                aria-label="Next week"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {weekRangeLabel}
            </p>
          </div>

          {/* Mobile 7-Day Switcher & Agenda View */}
          <div className="space-y-4 md:hidden">
            <div
              className="grid grid-cols-7 gap-1.5"
              role="tablist"
              aria-label="Select day of week"
            >
              {weekDays.map((day) => {
                const isSelected = day.dayIdx === mobileDayIdx;
                const isToday = day.iso === todayIso;
                const hasSessions = consultations.some(
                  (c) => c.appointment_date === day.iso,
                );
                const isHol = holidays.some((h) => h.date === day.iso);

                return (
                  <button
                    key={day.iso}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setMobileDayIdx(day.dayIdx)}
                    className={`flex flex-col items-center rounded-xl border py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "border-brand bg-brand text-brand-foreground"
                        : isToday
                          ? "border-brand/40 bg-brand/10 text-foreground"
                          : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    <span className="text-[11px] font-medium">
                      {SHORT_DAYS[day.dayIdx]}
                    </span>
                    <span className="mt-0.5 text-sm font-bold">
                      {day.date.getDate()}
                    </span>
                    <span className="mt-1 h-1.5 w-1.5 rounded-full">
                      {isHol ? (
                        <span className="block h-1.5 w-1.5 rounded-full bg-destructive" />
                      ) : hasSessions ? (
                        <span
                          className={`block h-1.5 w-1.5 rounded-full ${
                            isSelected ? "bg-brand-foreground" : "bg-brand"
                          }`}
                        />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedMobileDay ? (
              <Card className="border-border shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {DAYS_OF_WEEK[selectedMobileDay.dayIdx]},{" "}
                    {formatDate(selectedMobileDay.iso)}
                  </CardTitle>
                  <CardDescription>
                    {mobileDayIsHoliday
                      ? "Blocked as a holiday"
                      : mobileDayAvailability
                        ? `Available ${formatTimeString(mobileDayAvailability.startTime)} – ${formatTimeString(mobileDayAvailability.endTime)}`
                        : "Off schedule"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {mobileDayIsHoliday ? (
                    <div className="rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm font-medium text-destructive">
                      Time off blocked for this date. Clients cannot book new
                      sessions.
                    </div>
                  ) : null}

                  {mobileDayConsultations.length === 0 ? (
                    <EmptyState
                      icon={<CalendarIcon className="h-6 w-6" aria-hidden="true" />}
                      title="No consultations on this day"
                      description="Booked client appointments for this date will appear here."
                    />
                  ) : (
                    mobileDayConsultations.map((consultation) => (
                      <button
                        key={consultation.id}
                        type="button"
                        onClick={() => setSelectedConsultation(consultation)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {consultation.client_username || "Client"}
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatTimeString(consultation.start_time)} –{" "}
                            {formatTimeString(consultation.end_time)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <StatusBadge
                            status={consultation.status}
                            label={getConsultationStatusLabel(
                              consultation.status,
                            )}
                            tone={getConsultationStatusTone(consultation.status)}
                          />
                          {consultation.zoom_link ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand">
                              <Video className="h-3 w-3" aria-hidden="true" />
                              Link ready
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              Add link
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Desktop 7-Column Time-Grid */}
          <Card className="hidden overflow-hidden border-border bg-card shadow-xs md:block">
            <div className="flex border-b border-border bg-muted/50 text-sm font-semibold text-muted-foreground">
              <div className="w-20 shrink-0 border-r border-border py-3 text-center text-xs">
                Time
              </div>
              <div className="grid flex-1 grid-cols-7">
                {weekDays.map((day) => {
                  const isToday = day.iso === todayIso;
                  return (
                    <div
                      key={day.iso}
                      className={`border-r border-border py-3 text-center last:border-r-0 ${
                        isToday ? "bg-brand/10 text-brand" : ""
                      }`}
                    >
                      <div>{DAYS_OF_WEEK[day.dayIdx]}</div>
                      <div className="mt-0.5 text-xs font-normal text-muted-foreground">
                        {day.date.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="relative flex bg-background"
              style={{ height: `${WORK_HOURS.length * 64}px` }}
            >
              {/* Time Axis */}
              <div className="z-10 w-20 shrink-0 border-r border-border bg-background">
                {WORK_HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="relative h-[64px] border-b border-border/50 pr-2 text-right text-xs text-muted-foreground"
                  >
                    <span className="relative -top-2">
                      {String(hour).padStart(2, "0")}:00
                    </span>
                  </div>
                ))}
              </div>

              {/* Columns */}
              <div className="relative grid flex-1 grid-cols-7">
                {WORK_HOURS.map((hour) => (
                  <div
                    key={`line-${hour}`}
                    className="pointer-events-none absolute w-full border-b border-border/40"
                    style={{ top: `${(hour - 8) * 64}px` }}
                  />
                ))}

                {weekDays.map((day) => {
                  const isHoliday = holidays.some((h) => h.date === day.iso);
                  const dayAvailability = availability.find(
                    (a) => a.dayOfWeek === day.dayIdx,
                  );

                  const unavailableBlocks: { start: string; end: string }[] = [];
                  if (!dayAvailability) {
                    unavailableBlocks.push({ start: "08:00", end: "19:00" });
                  } else {
                    if (getTopPosition(dayAvailability.startTime) > 0) {
                      unavailableBlocks.push({
                        start: "08:00",
                        end: dayAvailability.startTime,
                      });
                    }
                    if (
                      getTopPosition(dayAvailability.endTime) <
                      getTopPosition("19:00")
                    ) {
                      unavailableBlocks.push({
                        start: dayAvailability.endTime,
                        end: "19:00",
                      });
                    }
                  }

                  const dayConsultations = consultations.filter(
                    (c) => c.appointment_date === day.iso,
                  );

                  return (
                    <div
                      key={day.iso}
                      className="relative h-full border-r border-border/50 last:border-r-0"
                    >
                      {!isHoliday
                        ? unavailableBlocks.map((block, i) => (
                            <div
                              key={`${day.iso}-off-${i}`}
                              className="absolute z-0 w-full bg-muted/45"
                              style={{
                                top: `${getTopPosition(block.start)}px`,
                                height: `${Math.max(0, getTopPosition(block.end) - getTopPosition(block.start))}px`,
                              }}
                            />
                          ))
                        : null}

                      {isHoliday ? (
                        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-destructive/10">
                          <span className="rotate-90 whitespace-nowrap rounded border border-destructive/30 bg-destructive/15 px-2 py-1 text-xs font-semibold tracking-widest text-destructive">
                            HOLIDAY
                          </span>
                        </div>
                      ) : null}

                      {dayConsultations.map((consultation) => (
                        <button
                          key={consultation.id}
                          type="button"
                          onClick={() => setSelectedConsultation(consultation)}
                          className={`group absolute left-[4%] z-20 flex w-[92%] flex-col justify-between overflow-hidden rounded-xl border p-2 text-left shadow-xs transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${getCalendarBlockClasses(
                            consultation.status,
                          )}`}
                          style={{
                            top: `${getTopPosition(consultation.start_time)}px`,
                            height: `${getBlockHeight(
                              consultation.start_time,
                              consultation.end_time,
                            )}px`,
                          }}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold leading-tight">
                              {consultation.client_username || "Client"}
                            </p>
                            <p className="text-[10px] opacity-80">
                              {formatTimeString(consultation.start_time)} –{" "}
                              {formatTimeString(consultation.end_time)}
                            </p>
                          </div>
                          <div className="flex items-center justify-between">
                            {consultation.zoom_link ? (
                              <Video
                                className="h-3.5 w-3.5 text-brand"
                                aria-label="Meeting link set"
                              />
                            ) : (
                              <AlertCircle
                                className="h-3.5 w-3.5 opacity-60"
                                aria-label="No meeting link yet"
                              />
                            )}
                            {consultation.status === "finished" ? (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-success"
                                aria-label="Completed"
                              />
                            ) : null}
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Availability & Holidays Tab */}
        <TabsContent value="availability" className="mt-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="text-lg">Weekly Working Hours</CardTitle>
                <CardDescription>
                  Choose the days and hours when clients can book consultations.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {DAYS_OF_WEEK.map((day, idx) => {
                  const slot = availability.find((a) => a.dayOfWeek === idx);
                  return (
                    <div
                      key={day}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3 sm:flex-row sm:items-center"
                    >
                      <label className="flex cursor-pointer select-none items-center gap-3">
                        <input
                          type="checkbox"
                          checked={Boolean(slot)}
                          onChange={() => toggleDayAvailability(idx)}
                          className="h-4 w-4 rounded border-border accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <span className="w-24 text-sm font-semibold text-foreground">
                          {day}
                        </span>
                      </label>

                      {slot ? (
                        <div className="flex items-center gap-2 pl-7 sm:pl-0">
                          <Input
                            type="time"
                            aria-label={`${day} start time`}
                            value={slot.startTime}
                            onChange={(e) =>
                              handleAvailabilityChange(
                                idx,
                                "startTime",
                                e.target.value,
                              )
                            }
                            className="h-9 w-32 text-xs"
                          />
                          <span className="text-muted-foreground">–</span>
                          <Input
                            type="time"
                            aria-label={`${day} end time`}
                            value={slot.endTime}
                            onChange={(e) =>
                              handleAvailabilityChange(
                                idx,
                                "endTime",
                                e.target.value,
                              )
                            }
                            className="h-9 w-32 text-xs"
                          />
                        </div>
                      ) : (
                        <span className="pl-7 text-xs font-medium text-muted-foreground sm:pl-0">
                          Unavailable
                        </span>
                      )}
                    </div>
                  );
                })}
              </CardContent>
              <CardFooter className="flex justify-end border-t border-border bg-muted/30 py-4">
                <Button
                  type="button"
                  onClick={() => void handleSaveAvailability()}
                  disabled={isSavingAvailability}
                  isLoading={isSavingAvailability}
                >
                  {hasSavedAvailability ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Saved
                    </>
                  ) : (
                    "Save Availability"
                  )}
                </Button>
              </CardFooter>
            </Card>

            <Card className="h-fit border-border shadow-xs">
              <form onSubmit={handleAddHoliday}>
                <CardHeader>
                  <CardTitle className="text-lg">Time Off &amp; Holidays</CardTitle>
                  <CardDescription>
                    Block specific dates so clients cannot schedule consultations
                    while you are away.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="holiday-date">Select Date to Block</Label>
                    <div className="flex gap-2">
                      <Input
                        id="holiday-date"
                        type="date"
                        min={todayIso}
                        required
                        value={holidayDateInput}
                        onChange={(e) => setHolidayDateInput(e.target.value)}
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={isAddingHoliday || !holidayDateInput}
                        isLoading={isAddingHoliday}
                        className="shrink-0"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Block Date
                      </Button>
                    </div>
                  </div>

                  <div className="border-t border-border pt-4">
                    <h3 className="mb-3 text-sm font-semibold text-foreground">
                      Blocked Dates
                    </h3>
                    {holidays.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No dates blocked yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {holidays.map((holiday) => (
                          <div
                            key={holiday.id}
                            className="flex items-center justify-between rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-2.5"
                          >
                            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                              <CalendarIcon
                                className="h-4 w-4 text-destructive"
                                aria-hidden="true"
                              />
                              {formatDate(holiday.date)}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove blocked date ${holiday.date}`}
                              className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setHolidayToDelete(holiday)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </form>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <ConsultationDetailDialog
        consultation={selectedConsultation}
        open={selectedConsultation !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedConsultation(null);
        }}
        onConsultationUpdated={handleConsultationUpdated}
      />

      <ConfirmDialog
        open={holidayToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeletingHoliday) setHolidayToDelete(null);
        }}
        title="Remove blocked date?"
        description={
          holidayToDelete
            ? `Clients will be able to book consultations on ${formatDate(holidayToDelete.date)} according to your weekly working hours.`
            : ""
        }
        confirmLabel="Remove Block"
        variant="destructive"
        isLoading={isDeletingHoliday}
        onConfirm={() => void confirmRemoveHoliday()}
      />
    </div>
  );
}

export default function SchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
        </div>
      }
    >
      <SchedulePageInner />
    </Suspense>
  );
}
