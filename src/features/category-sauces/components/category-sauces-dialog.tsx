"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { t, tReplace } from "@/lib/i18n";

import {
  useCategorySaucesQuery,
  useToggleCategorySauceActiveMutation,
} from "../hooks";
import type { CategorySauce } from "../types";
import { CategorySauceFormDialog } from "./category-sauce-form-dialog";
import { DeleteCategorySauceDialog } from "./delete-category-sauce-dialog";

interface CategorySaucesDialogProps {
  categoryId: string;
  categoryName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CategorySaucesDialog({
  categoryId,
  categoryName,
  open,
  onOpenChange,
}: CategorySaucesDialogProps) {
  const { locale } = useAuth();
  const saucesQuery = useCategorySaucesQuery(categoryId);
  const toggleActive = useToggleCategorySauceActiveMutation(categoryId);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategorySauce | null>(null);
  const [deleting, setDeleting] = useState<CategorySauce | null>(null);

  const sauces = useMemo(() => {
    const list = saucesQuery.data ?? [];
    return [...list].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    );
  }, [saucesQuery.data]);

  const loading = saucesQuery.isLoading;

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(sauce: CategorySauce) {
    setEditing(sauce);
    setFormOpen(true);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3 pr-6">
              <div className="min-w-0 space-y-1">
                <DialogTitle>{t("categorySaucesTitle", locale)}</DialogTitle>
                <DialogDescription>
                  {tReplace(
                    "categorySaucesFor",
                    { name: categoryName },
                    locale,
                  )}
                </DialogDescription>
              </div>
              <Button
                type="button"
                size="sm"
                className="shrink-0 bg-brand-orange hover:bg-brand-orange-600"
                onClick={openCreate}
              >
                <Plus data-icon="inline-start" />
                {t("addSauce", locale)}
              </Button>
            </div>
          </DialogHeader>

          <div className="mt-2">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : sauces.length === 0 ? (
              <p className="rounded-xl border border-dashed border-brand-orange-200 bg-brand-orange-50/40 px-4 py-8 text-center text-sm text-muted-foreground">
                {t("saucesEmpty", locale)}
              </p>
            ) : (
              <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
                {sauces.map((sauce) => (
                  <li
                    key={sauce.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-brand-charcoal">
                        {sauce.name}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        #{sauce.sortOrder}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Switch
                        checked={sauce.isActive}
                        disabled={toggleActive.isPending}
                        onCheckedChange={(checked) =>
                          toggleActive.mutate({
                            id: sauce.id,
                            isActive: checked,
                          })
                        }
                        aria-label={t("toggleSauceActive", locale)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("edit", locale)}
                        onClick={() => openEdit(sauce)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("delete", locale)}
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleting(sauce)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CategorySauceFormDialog
        categoryId={categoryId}
        open={formOpen}
        onOpenChange={setFormOpen}
        sauce={editing}
      />
      <DeleteCategorySauceDialog
        categoryId={categoryId}
        open={Boolean(deleting)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleting(null);
        }}
        sauce={deleting}
      />
    </>
  );
}
