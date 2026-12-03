"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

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
import { t } from "@/lib/i18n";

import { useCreateCuisinierMutation } from "../hooks";

const createCuisinierSchema = z.object({
  fullName: z.string().trim().min(1, "Le nom est requis").max(120),
  email: z.string().trim().email("E-mail invalide"),
  password: z.string().min(6, "6 caractères minimum").max(128),
});

type CreateCuisinierFormValues = z.infer<typeof createCuisinierSchema>;

interface CreateCuisinierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateCuisinierDialog({
  open,
  onOpenChange,
}: CreateCuisinierDialogProps) {
  const { locale } = useAuth();
  const createMutation = useCreateCuisinierMutation();
  const pending = createMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateCuisinierFormValues>({
    resolver: zodResolver(createCuisinierSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({ fullName: "", email: "", password: "" });
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      onOpenChange(false);
    } catch {
      // Toast handled in mutation onError
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{t("cuisinierCreateTitle", locale)}</DialogTitle>
          <DialogDescription>
            {t("cuisinierCreateSubtitle", locale)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="cuisinier-fullname">
              {t("driverFullName", locale)}
            </Label>
            <Input
              id="cuisinier-fullname"
              aria-invalid={!!errors.fullName}
              disabled={pending}
              {...register("fullName")}
            />
            {errors.fullName ? (
              <p className="text-sm text-destructive">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cuisinier-email">{t("email", locale)}</Label>
            <Input
              id="cuisinier-email"
              type="email"
              autoComplete="off"
              aria-invalid={!!errors.email}
              disabled={pending}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cuisinier-password">{t("password", locale)}</Label>
            <Input
              id="cuisinier-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              disabled={pending}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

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
