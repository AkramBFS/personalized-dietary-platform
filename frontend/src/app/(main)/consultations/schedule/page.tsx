import type { Metadata } from "next";
import { Calendar } from "lucide-react";
import ScheduleConsultation from "@/components/scheduleconsultation";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Schedule Consultation",
  description:
    "Select an available time slot for your 1-on-1 SVMB nutrition consultation.",
};

export default async function ScheduleConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const nutritionistId = rawId?.trim() || null;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        {nutritionistId ? (
          <ScheduleConsultation nutritionistId={nutritionistId} />
        ) : (
          <div className="mx-auto max-w-xl px-6 pt-36 pb-24">
            <EmptyState
              icon={<Calendar className="h-6 w-6" aria-hidden="true" />}
              title="No nutritionist selected"
              description="Choose a certified nutritionist from the directory first to view their open time slots and book a session."
              actionLabel="Browse Nutritionists"
              actionHref="/consultations/nutritionists"
            />
          </div>
        )}
      </main>
      <FooterSection />
    </div>
  );
}
