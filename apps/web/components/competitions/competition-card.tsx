"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  MapPin,
  Users,
  UserPlus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Star,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Competition, CompetitionEntry, CompetitionType } from "@benimkulubum/shared";
import { COMPETITION_TYPE_LABELS } from "@benimkulubum/shared";

// ---- Type badge color map ----

const TYPE_BADGE_COLORS: Record<CompetitionType, string> = {
  showjumping: "bg-orange-100 text-orange-800 border-orange-200",
  dressage: "bg-purple-100 text-purple-800 border-purple-200",
  endurance: "bg-green-100 text-green-800 border-green-200",
  eventing: "bg-blue-100 text-blue-800 border-blue-200",
};

// ---- Ranking colors for top 3 ----

const RANKING_STYLES: Record<number, string> = {
  1: "text-yellow-600 font-bold",
  2: "text-gray-500 font-bold",
  3: "text-amber-700 font-bold",
};

type CompetitionEntryWithNames = CompetitionEntry & {
  competitionName?: string;
  riderName?: string;
  horseName?: string;
};

interface CompetitionCardProps {
  competition: Competition;
  entries: CompetitionEntryWithNames[];
  isPast?: boolean;
  onEdit?: (competition: Competition) => void;
  onDelete?: (competition: Competition) => void;
  onAddParticipant?: (competition: Competition) => void;
  onEnterResults?: (competition: Competition) => void;
  readOnly?: boolean;
  highlightRiderIds?: string[];
}

export function CompetitionCard({
  competition,
  entries,
  isPast = false,
  onEdit,
  onDelete,
  onAddParticipant,
  onEnterResults,
  readOnly = false,
  highlightRiderIds = [],
}: CompetitionCardProps) {
  const [expanded, setExpanded] = useState(false);

  const formattedDate = new Date(competition.startDate).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const sortedEntries = isPast
    ? [...entries].sort((a, b) => (a.ranking ?? 999) - (b.ranking ?? 999))
    : entries;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
    >
      <Card
        className={cn(
          "overflow-hidden cursor-pointer transition-shadow hover:shadow-md",
          expanded && "ring-1 ring-primary/20"
        )}
      >
        <div className="p-5" onClick={() => setExpanded(!expanded)}>
          {/* Header row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold truncate">{competition.name}</h3>
                <Badge
                  variant="outline"
                  className={cn("font-medium shrink-0", TYPE_BADGE_COLORS[competition.type])}
                >
                  {COMPETITION_TYPE_LABELS[competition.type]}
                </Badge>
              </div>

              {/* Info row */}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formattedDate}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {competition.location}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {entries.length} katilimci
                </span>
              </div>
            </div>

            {/* Expand indicator */}
            <div className="shrink-0 pt-1 text-muted-foreground">
              {expanded ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </div>
          </div>

          {/* Action buttons (admin only) */}
          {!readOnly && (
            <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
              {!isPast && onAddParticipant && (
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAddParticipant(competition)}
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Katilimci Ekle
                  </Button>
                </motion.div>
              )}
              {isPast && onEnterResults && (
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEnterResults(competition)}
                  >
                    <ClipboardList className="mr-1.5 h-3.5 w-3.5" />
                    Sonuc Gir
                  </Button>
                </motion.div>
              )}
              {onEdit && (
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit(competition)}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Duzenle
                  </Button>
                </motion.div>
              )}
              {onDelete && (
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onDelete(competition)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Sil
                  </Button>
                </motion.div>
              )}
            </div>
          )}
        </div>

        {/* Expandable content */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <CardContent className="pt-0 pb-4">
                <div className="border-t pt-4">
                  {competition.description && (
                    <p className="text-sm text-muted-foreground mb-4">
                      {competition.description}
                    </p>
                  )}

                  {sortedEntries.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic text-center py-4">
                      Henuz katilimci eklenmemis
                    </p>
                  ) : isPast ? (
                    /* Past competition: results table */
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[80px]">Siralama</TableHead>
                            <TableHead>Binici</TableHead>
                            <TableHead>At</TableHead>
                            <TableHead className="w-[80px]">Skor</TableHead>
                            <TableHead className="w-[80px]">Sure</TableHead>
                            <TableHead className="w-[100px]">Sonuc</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sortedEntries.map((entry, idx) => {
                            const isHighlighted = highlightRiderIds.includes(entry.riderId);
                            return (
                              <motion.tr
                                key={entry.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className={cn(
                                  "border-b transition-colors hover:bg-muted/50",
                                  isHighlighted && "bg-primary/5"
                                )}
                              >
                                <TableCell>
                                  <span className={cn(
                                    "flex items-center gap-1",
                                    RANKING_STYLES[entry.ranking ?? 0]
                                  )}>
                                    {entry.ranking && entry.ranking <= 3 && (
                                      <Star className="h-3.5 w-3.5 fill-current" />
                                    )}
                                    {entry.ranking ?? "-"}
                                  </span>
                                </TableCell>
                                <TableCell className={cn(
                                  "font-medium",
                                  isHighlighted && "text-primary"
                                )}>
                                  {entry.riderName}
                                </TableCell>
                                <TableCell>{entry.horseName}</TableCell>
                                <TableCell>{entry.score ?? "-"}</TableCell>
                                <TableCell>
                                  {entry.result === "Tamamladi" || entry.result === "Tamamlandi"
                                    ? (entry.notes ?? "-")
                                    : "-"}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs",
                                      entry.result === "Tamamladi" || entry.result === "Tamamlandi"
                                        ? "bg-green-50 text-green-700 border-green-200"
                                        : entry.result === "Elendi"
                                        ? "bg-red-50 text-red-700 border-red-200"
                                        : "bg-gray-50 text-gray-700 border-gray-200"
                                    )}
                                  >
                                    {entry.result ?? "-"}
                                  </Badge>
                                </TableCell>
                              </motion.tr>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    /* Upcoming competition: participant list */
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>Binici</TableHead>
                            <TableHead>At</TableHead>
                            <TableHead>Kategori</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sortedEntries.map((entry, idx) => {
                            const isHighlighted = highlightRiderIds.includes(entry.riderId);
                            return (
                              <motion.tr
                                key={entry.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className={cn(
                                  "border-b transition-colors hover:bg-muted/50",
                                  isHighlighted && "bg-primary/5"
                                )}
                              >
                                <TableCell>{idx + 1}</TableCell>
                                <TableCell className={cn(
                                  "font-medium",
                                  isHighlighted && "text-primary"
                                )}>
                                  {entry.riderName}
                                </TableCell>
                                <TableCell>{entry.horseName}</TableCell>
                                <TableCell>{entry.category ?? "-"}</TableCell>
                              </motion.tr>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}
