"use client";

import { useState } from "react";
import { Lock, Trash2, GripVertical, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface StockCategoryItem {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isSystem: boolean;
}

interface StockCategoryManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: StockCategoryItem[];
  onAdd: (name: string, slug: string) => void;
  onUpdate: (id: string, data: Partial<StockCategoryItem>) => void;
  onRemove: (id: string) => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "_");
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function StockCategoryManager({
  open,
  onOpenChange,
  categories,
  onAdd,
  onUpdate,
  onRemove,
}: StockCategoryManagerProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const sortedCategories = [...categories].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;

    const slug = generateSlug(trimmed);
    if (!slug) return;

    // Check for duplicate slug
    const exists = categories.some((c) => c.slug === slug);
    if (exists) return;

    onAdd(trimmed, slug);
    setNewName("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  const handleStartEdit = (cat: StockCategoryItem) => {
    if (cat.isSystem) return;
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  const handleSaveEdit = (cat: StockCategoryItem) => {
    const trimmed = editingName.trim();
    if (!trimmed || trimmed === cat.name) {
      setEditingId(null);
      return;
    }
    onUpdate(cat.id, { name: trimmed });
    setEditingId(null);
  };

  const handleEditKeyDown = (e: React.KeyboardEvent, cat: StockCategoryItem) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveEdit(cat);
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  };

  const generatedSlug = generateSlug(newName);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[500px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Stok Kategorileri</DialogTitle>
          <DialogDescription>
            Stok kategorilerini yonetin. Sistem kategorileri silinemez.
          </DialogDescription>
        </DialogHeader>

        {/* Category List */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1 min-h-0">
          {sortedCategories.map((cat) => (
            <div
              key={cat.id}
              className={cn(
                "flex items-center gap-2 p-2.5 rounded-lg border transition-colors",
                cat.isSystem ? "bg-muted/30" : "hover:bg-muted/50"
              )}
            >
              <GripVertical className="h-4 w-4 text-muted-foreground/50 shrink-0" />

              <div className="flex-1 min-w-0">
                {editingId === cat.id ? (
                  <Input
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleSaveEdit(cat)}
                    onKeyDown={(e) => handleEditKeyDown(e, cat)}
                    className="h-7 text-sm"
                    autoFocus
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartEdit(cat)}
                    className={cn(
                      "text-sm font-medium text-left truncate block w-full",
                      cat.isSystem && "cursor-default"
                    )}
                  >
                    {cat.name}
                  </button>
                )}
                <span className="text-xs text-muted-foreground">{cat.slug}</span>
              </div>

              <Badge variant="outline" className="text-[10px] shrink-0">
                {cat.sortOrder}
              </Badge>

              {cat.isSystem ? (
                <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onRemove(cat.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          ))}

          {sortedCategories.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Henuz kategori bulunmuyor.
            </p>
          )}
        </div>

        {/* Add new category form */}
        <div className="border-t pt-4 mt-2 space-y-2">
          <p className="text-sm font-medium">Yeni Kategori Ekle</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 space-y-1">
              <Input
                placeholder="Kategori adi..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              {newName.trim() && generatedSlug && (
                <p className="text-xs text-muted-foreground">
                  Slug: <span className="font-mono">{generatedSlug}</span>
                </p>
              )}
            </div>
            <Button
              onClick={handleAdd}
              disabled={
                !newName.trim() ||
                !generatedSlug ||
                categories.some((c) => c.slug === generatedSlug)
              }
              size="sm"
            >
              <Plus className="h-4 w-4 mr-1" />
              Ekle
            </Button>
          </div>
          {newName.trim() &&
            generatedSlug &&
            categories.some((c) => c.slug === generatedSlug) && (
              <p className="text-xs text-destructive">
                Bu slug zaten mevcut.
              </p>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
