"use client";

import { useMemo } from "react";
import {
  useClubUsers,
  useHorses,
  useArenas,
  useCompetitions,
  useMembershipTypes,
  useEquipment,
  useStockItems,
} from "./use-club-data";

// ---------------------------------------------------------------------------
// Individual map hooks
// ---------------------------------------------------------------------------

/** Map of userId → display name (firstName + lastName fallback) */
export function useUserMap(): Record<string, string> {
  const { data: users } = useClubUsers();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const u of users) {
      const name =
        (u.displayName as string) ||
        `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim();
      if (name) m[u.id as string] = name;
    }
    return m;
  }, [users]);
}

/** Map of horseId → horse name */
export function useHorseMap(): Record<string, string> {
  const { data: horses } = useHorses();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const h of horses) {
      const name = (h.name as string) || (h.displayName as string) || "";
      if (name) m[h.id as string] = name;
    }
    return m;
  }, [horses]);
}

/** Map of arenaId → arena name */
export function useArenaMap(): Record<string, string> {
  const { data: arenas } = useArenas();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const a of arenas) {
      const name = (a.name as string) || "";
      if (name) m[a.id as string] = name;
    }
    return m;
  }, [arenas]);
}

/** Map of competitionId → competition name */
export function useCompetitionMap(): Record<string, string> {
  const { data: competitions } = useCompetitions();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of competitions) {
      const name = (c.name as string) || "";
      if (name) m[c.id as string] = name;
    }
    return m;
  }, [competitions]);
}

/** Map of membershipTypeId → membership type name */
export function useMembershipTypeMap(): Record<string, string> {
  const { data: types } = useMembershipTypes();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const t of types) {
      const name = (t.name as string) || "";
      if (name) m[t.id as string] = name;
    }
    return m;
  }, [types]);
}

/** Map of equipmentId → equipment name */
export function useEquipmentMap(): Record<string, string> {
  const { data: equipment } = useEquipment();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const e of equipment) {
      const name = (e.name as string) || "";
      if (name) m[e.id as string] = name;
    }
    return m;
  }, [equipment]);
}

/** Map of stockItemId → stock item name */
export function useStockItemMap(): Record<string, string> {
  const { data: items } = useStockItems();
  return useMemo(() => {
    const m: Record<string, string> = {};
    for (const i of items) {
      const name = (i.name as string) || "";
      if (name) m[i.id as string] = name;
    }
    return m;
  }, [items]);
}

// ---------------------------------------------------------------------------
// Composite hook — returns the 3 most common maps + a resolve helper
// ---------------------------------------------------------------------------

export function useEntityMaps() {
  const userMap = useUserMap();
  const horseMap = useHorseMap();
  const arenaMap = useArenaMap();

  const resolve = useMemo(() => {
    const maps: Record<string, Record<string, string>> = {
      user: userMap,
      horse: horseMap,
      arena: arenaMap,
    };
    return (type: "user" | "horse" | "arena", id: string | undefined | null): string => {
      if (!id) return "—";
      return maps[type]?.[id] || "—";
    };
  }, [userMap, horseMap, arenaMap]);

  return { userMap, horseMap, arenaMap, resolve };
}
