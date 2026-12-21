"use client";

import { useMemo } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { TrainerSidebar } from "@/components/layout/trainer-sidebar";
import { PageTransition } from "@/components/layout/page-transition";
import { AnnouncementBanner } from "@/components/announcements/announcement-banner";
import { RoleGuard } from "@/components/auth/role-guard";
import { useAnnouncements } from "@/lib/hooks/use-club-data";
import type { Announcement } from "@benimkulubum/shared";

function toDate(val: unknown): Date {
  if (!val) return new Date(0);
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return new Date(0);
}

export default function TrainerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: rawAnnouncements } = useAnnouncements();

  const bannerAnnouncements: Announcement[] = useMemo(() =>
    rawAnnouncements
      .filter(
        (a) =>
          a.isPublished === true &&
          ((a.priority as string) === "URGENT" || (a.priority as string) === "HIGH") &&
          Array.isArray(a.targetRoles) &&
          (a.targetRoles as string[]).includes("TRAINER")
      )
      .map((a) => ({
        id: a.id as string,
        clubId: (a.clubId as string) ?? "",
        title: (a.title as string) ?? "",
        content: (a.content as string) ?? "",
        priority: (a.priority as string) ?? "NORMAL",
        authorId: (a.authorId as string) ?? "",
        targetRoles: (a.targetRoles as string[]) ?? [],
        isPublished: true,
        publishedAt: toDate(a.publishedAt),
        createdAt: toDate(a.createdAt),
      } as Announcement)),
    [rawAnnouncements]
  );

  return (
    <RoleGuard allowedRoles={["TRAINER"]}>
      <DashboardLayout sidebar={<TrainerSidebar />}>
        <AnnouncementBanner announcements={bannerAnnouncements} />
        <PageTransition>{children}</PageTransition>
      </DashboardLayout>
    </RoleGuard>
  );
}
