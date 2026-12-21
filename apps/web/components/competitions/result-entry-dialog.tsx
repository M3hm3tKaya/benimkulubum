"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Save, Trophy, ArrowUpDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Competition, CompetitionEntry } from "@benimkulubum/shared";
import { COMPETITION_TYPE_LABELS } from "@benimkulubum/shared";

// ---- Result row for internal state ----

interface ResultRow {
  entryId: string;
  riderName: string;
  horseName: string;
  ranking: number | undefined;
  score: number | undefined;
  time: string;
  result: string;
}

interface ResultEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  competition: Competition | null;
  entries: (CompetitionEntry & { riderName?: string; horseName?: string })[];
  onSubmit: (results: ResultRow[]) => void;
}

const RESULT_OPTIONS = [
  "Tamamladi",
  "Elendi",
  "Cekildi",
  "Diskalifiye",
];

const fieldVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.25, ease: "easeOut" },
  }),
};

export function ResultEntryDialog({
  open,
  onOpenChange,
  competition,
  entries,
  onSubmit,
}: ResultEntryDialogProps) {
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [sorted, setSorted] = useState(false);

  // Initialize rows from entries
  useEffect(() => {
    if (open && entries.length > 0) {
      setRows(
        entries.map((e) => ({
          entryId: e.id,
          riderName: e.riderName ?? "",
          horseName: e.horseName ?? "",
          ranking: e.ranking,
          score: e.score,
          time: e.notes ?? "",
          result: e.result ?? "",
        }))
      );
      setSorted(false);
    }
  }, [open, entries]);

  const updateRow = (idx: number, field: keyof ResultRow, value: string | number | undefined) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  const handleSort = () => {
    setRows((prev) =>
      [...prev].sort((a, b) => (a.ranking ?? 999) - (b.ranking ?? 999))
    );
    setSorted(true);
  };

  const hasAtLeastOneResult = rows.some(
    (r) => r.ranking !== undefined || r.score !== undefined || r.result !== ""
  );

  const handleSubmit = () => {
    if (!hasAtLeastOneResult) return;
    onSubmit(rows);
    onOpenChange(false);
  };

  if (!competition) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Sonuc Girisi
          </DialogTitle>
          <DialogDescription>
            {competition.name} yarisinin sonuclarini girin.
          </DialogDescription>
        </DialogHeader>

        {/* Competition info */}
        <motion.div
          custom={0}
          variants={fieldVariants}
          initial="hidden"
          animate="visible"
          className="rounded-lg bg-muted/50 p-3 text-sm"
        >
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-semibold">{competition.name}</span>
            <span className="text-muted-foreground">
              {new Date(competition.startDate).toLocaleDateString("tr-TR")}
            </span>
            <span className="text-muted-foreground">{competition.location}</span>
            <Badge variant="outline" className="text-xs">
              {COMPETITION_TYPE_LABELS[competition.type]}
            </Badge>
          </div>
        </motion.div>

        {/* Results table */}
        <motion.div
          custom={1}
          variants={fieldVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">
              {rows.length} katilimci
            </span>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button size="sm" variant="outline" onClick={handleSort}>
                <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" />
                Siralamaya Gore Sirala
              </Button>
            </motion.div>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[140px]">Binici</TableHead>
                  <TableHead className="w-[120px]">At</TableHead>
                  <TableHead className="w-[80px]">Siralama</TableHead>
                  <TableHead className="w-[80px]">Skor</TableHead>
                  <TableHead className="w-[100px]">Sure</TableHead>
                  <TableHead className="w-[130px]">Sonuc</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {rows.map((row, idx) => (
                    <motion.tr
                      key={row.entryId}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className={cn(
                        "border-b",
                        sorted && row.ranking && row.ranking <= 3 && "bg-yellow-50/50"
                      )}
                    >
                      <TableCell className="font-medium text-sm py-2">
                        {row.riderName}
                      </TableCell>
                      <TableCell className="text-sm py-2">
                        {row.horseName}
                      </TableCell>
                      <TableCell className="py-2">
                        <Input
                          type="number"
                          min={1}
                          className="h-8 w-16 text-sm"
                          placeholder="-"
                          value={row.ranking ?? ""}
                          onChange={(e) =>
                            updateRow(
                              idx,
                              "ranking",
                              e.target.value ? parseInt(e.target.value) : undefined
                            )
                          }
                        />
                      </TableCell>
                      <TableCell className="py-2">
                        <Input
                          type="number"
                          step="0.1"
                          className="h-8 w-16 text-sm"
                          placeholder="-"
                          value={row.score ?? ""}
                          onChange={(e) =>
                            updateRow(
                              idx,
                              "score",
                              e.target.value ? parseFloat(e.target.value) : undefined
                            )
                          }
                        />
                      </TableCell>
                      <TableCell className="py-2">
                        <Input
                          className="h-8 w-24 text-sm"
                          placeholder="0:00.00"
                          value={row.time}
                          onChange={(e) => updateRow(idx, "time", e.target.value)}
                        />
                      </TableCell>
                      <TableCell className="py-2">
                        <Select
                          value={row.result}
                          onValueChange={(v) => updateRow(idx, "result", v)}
                        >
                          <SelectTrigger className="h-8 w-[120px] text-sm">
                            <SelectValue placeholder="Sec" />
                          </SelectTrigger>
                          <SelectContent>
                            {RESULT_OPTIONS.map((opt) => (
                              <SelectItem key={opt} value={opt}>
                                {opt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>
        </motion.div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Iptal
          </Button>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleSubmit} disabled={!hasAtLeastOneResult}>
              <Save className="mr-2 h-4 w-4" />
              Sonuclari Kaydet
            </Button>
          </motion.div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
