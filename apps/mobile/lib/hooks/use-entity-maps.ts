import { useMemo } from "react";
import { useClubUsers, useHorses, useArenas } from "./use-club-data";

/** Map of userId -> display name (firstName + lastName fallback) */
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

/** Map of horseId -> horse name */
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

/** Map of arenaId -> arena name */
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

/** Composite hook - returns the 3 most common maps + a resolve helper */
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
    return (
      type: "user" | "horse" | "arena",
      id: string | undefined | null
    ): string => {
      if (!id) return "—";
      return maps[type]?.[id] || "—";
    };
  }, [userMap, horseMap, arenaMap]);

  return { userMap, horseMap, arenaMap, resolve };
}
