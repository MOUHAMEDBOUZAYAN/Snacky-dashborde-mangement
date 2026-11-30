"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";

import {
  useCreateCategorySauceMutation,
  useUpdateCategorySauceMutation,
} from "../hooks";
import {
  createCategorySauceSchema,
  type CreateCategorySauceFormValues,
} from "../schemas";
import type { CategorySauce } from "../types";

interface CategorySauceFormDialogProps {
  categoryId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sauce?: CategorySauce | null;
}

export function CategorySauceFormDialog({
  categoryId,
  open,
  onOpenChange,
  sauce,
}: CategorySauceFormDialogProps) {
  const { locale } = useAuth();
  const createMutation = useCreateCategorySauceMutation(categoryId);
  const updateMutation = useUpdateCategorySauceMutation(categoryId);
  const isEdit = Boolean(sauce);
  const pending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateCategorySauceFormValues>({
    resolver: zodResolver(createCategorySauceSchema),
    defaultValues: {
      name: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (sauce) {
      reset({
        name: sauce.name,
        sortOrder: sauce.sortOrder,
        isActive: sauce.isActive,
      });
    } else {
      reset({ name: "", sortOrder: 0, isActive: true });
    }
  }, [open, sauce, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isEdit && sauce) {
        await updateMutation.mutateAsync({
          id: sauce.id,
          input: {
            name: values.name.trim(),
            sortOrder: values.sortOrder,
            isActive: values.isActive,
          },
        });
      } else {
        await createMutation.mutateAsync({
          categoryId,
          name: values.name.trim(),
          sortOrder: values.sortOrder,
          isActive: values.isActive,
        });
      }
      onOpenChange(false);
    } catch {
      // Toast handled in mutation onError
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t("editSauce", locale) : t("addSauce", locale)}
          </DialogTitle>
          <DialogDescription>
            {t("categorySaucesSubtitle", locale)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="category-sauce-name">{t("sauceName", locale)}</Label>
            <Input
              id="category-sauce-name"
              aria-invalid={!!errors.name}
              disabled={pending}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-sauce-sort">
              {t("sauceSortOrder", locale)}
            </Label>
            <Input
              id="category-sauce-sort"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              aria-invalid={!!errors.sortOrder}
              disabled={pending}
              {...register("sortOrder")}
            />
            {errors.sortOrder ? (
              <p className="text-sm text-destructive">
                {errors.sortOrder.message}
              </p>
            ) : null}
          </div>

          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                <Label htmlFor="category-sauce-active">
                  {field.value
                    ? t("sauceActive", locale)
                    : t("sauceInactive", locale)}
                </Label>
                <Switch
                  id="category-sauce-active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={pending}
                />
              </div>
            )}
          />

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              {t("cancel", locale)}
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="bg-brand-orange hover:bg-brand-orange-600"
            >
              {pending ? t("loading", locale) : t("save", locale)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
