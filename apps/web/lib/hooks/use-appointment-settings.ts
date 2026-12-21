"use client";

import { useMemo } from "react";
import { useClubDoc } from "./use-club-data";
import {
  DEFAULT_APPOINTMENT_SETTINGS,
  type AppointmentType,
  type RiderLevel,
  type LevelCompatibility,
  type LessonCategory,
  type WizardStartMode,
  type ArenaLevelMixPolicy,
} from "@benimkulubum/shared";

export type AppointmentSettings = typeof DEFAULT_APPOINTMENT_SETTINGS & {
  ownerPriorityWindow: { start: string; end: string };
  lessonPriorityWindow: { start: string; end: string };
};

export function useAppointmentSettings() {
  const { data: clubData, loading } = useClubDoc();

  const settings: AppointmentSettings = useMemo(() => {
    const raw = (clubData?.settings as Record<string, unknown>) ?? {};
    const D = DEFAULT_APPOINTMENT_SETTINGS;

    return {
      timeSlotStart: (raw.timeSlotStart as string) ?? D.timeSlotStart,
      timeSlotEnd: (raw.timeSlotEnd as string) ?? D.timeSlotEnd,
      timeSlotIntervalMinutes: (raw.timeSlotIntervalMinutes as number) ?? D.timeSlotIntervalMinutes,
      adminDurationOptions: (raw.adminDurationOptions as number[]) ?? D.adminDurationOptions,
      memberDurationOptions: (raw.memberDurationOptions as number[]) ?? D.memberDurationOptions,
      defaultDuration: (raw.defaultDuration as number) ?? D.defaultDuration,
      ownerPriorityStart: (raw.ownerPriorityStart as string) ?? D.ownerPriorityStart,
      ownerPriorityEnd: (raw.ownerPriorityEnd as string) ?? D.ownerPriorityEnd,
      lessonPriorityStart: (raw.lessonPriorityStart as string) ?? D.lessonPriorityStart,
      lessonPriorityEnd: (raw.lessonPriorityEnd as string) ?? D.lessonPriorityEnd,
      ownerPriorityWindow: {
        start: (raw.ownerPriorityStart as string) ?? D.ownerPriorityStart,
        end: (raw.ownerPriorityEnd as string) ?? D.ownerPriorityEnd,
      },
      lessonPriorityWindow: {
        start: (raw.lessonPriorityStart as string) ?? D.lessonPriorityStart,
        end: (raw.lessonPriorityEnd as string) ?? D.lessonPriorityEnd,
      },
      bookingLeadTimeHours: (raw.bookingLeadTimeHours as number) ?? D.bookingLeadTimeHours,
      cancellationDeadlineHours: (raw.cancellationDeadlineHours as number) ?? D.cancellationDeadlineHours,
      maxRidersPerLesson: (raw.maxRidersPerLesson as number) ?? D.maxRidersPerLesson,
      defaultMaxDailyLessons: (raw.defaultMaxDailyLessons as number) ?? D.defaultMaxDailyLessons,
      defaultMaxDailyWorkMinutes: (raw.defaultMaxDailyWorkMinutes as number) ?? D.defaultMaxDailyWorkMinutes,
      dailyLimitEnforcement: (raw.dailyLimitEnforcement as "SOFT" | "HARD") ?? D.dailyLimitEnforcement,
      memberSelectableTypes: (raw.memberSelectableTypes as AppointmentType[]) ?? D.memberSelectableTypes,
      levelCompatibility: (raw.levelCompatibility as Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>) ?? D.levelCompatibility,
      lessonCategoryPricing: (raw.lessonCategoryPricing as Record<LessonCategory, number>) ?? D.lessonCategoryPricing,
      memberCanChooseHorse: (raw.memberCanChooseHorse as boolean) ?? D.memberCanChooseHorse,
      defaultWizardMode: (raw.defaultWizardMode as WizardStartMode) ?? D.defaultWizardMode,
      beginnerIntroText: (raw.beginnerIntroText as string) ?? D.beginnerIntroText,
      levelSelectableTypes: (raw.levelSelectableTypes as Record<RiderLevel, AppointmentType[]>) ?? D.levelSelectableTypes,
      blockStallionMareMix: (raw.blockStallionMareMix as boolean) ?? D.blockStallionMareMix,
      levelMixPolicy: (raw.levelMixPolicy as ArenaLevelMixPolicy) ?? D.levelMixPolicy,
      groupRideQuota: (raw.groupRideQuota as number) ?? D.groupRideQuota,
      cancellationPenaltyEnabled: (raw.cancellationPenaltyEnabled as boolean) ?? D.cancellationPenaltyEnabled,
      cancellationPenaltyAmount: (raw.cancellationPenaltyAmount as number) ?? D.cancellationPenaltyAmount,
      guestRidePrice: (raw.guestRidePrice as number) ?? D.guestRidePrice,
      guestRideDurationMinutes: (raw.guestRideDurationMinutes as number) ?? D.guestRideDurationMinutes,
      whatsappEnabled: (raw.whatsappEnabled as boolean) ?? D.whatsappEnabled,
      whatsappNumber: (raw.whatsappNumber as string) ?? D.whatsappNumber,
      federationIframeUrl: (raw.federationIframeUrl as string) ?? D.federationIframeUrl,
      packageLowThreshold: (raw.packageLowThreshold as number) ?? D.packageLowThreshold,
    };
  }, [clubData]);

  return { settings, loading };
}
