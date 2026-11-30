"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { t } from "@/lib/i18n";

import * as categorySaucesApi from "./api";
import type {
  CategorySauce,
  CreateCategorySauceInput,
  UpdateCategorySauceInput,
} from "./types";

export function categorySauceKeys(categoryId: string) {
  return ["category-sauces", categoryId] as const;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function useCategorySaucesQuery(categoryId: string) {
  return useQuery({
    queryKey: categorySauceKeys(categoryId),
    queryFn: () => categorySaucesApi.fetchCategorySauces(categoryId),
    enabled: Boolean(categoryId),
  });
}

export function useCreateCategorySauceMutation(categoryId: string) {
  const qc = useQueryClient();
  const { locale } = useAuth();

  return useMutation({
    mutationFn: (input: CreateCategorySauceInput) =>
      categorySaucesApi.createCategorySauce(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: categorySauceKeys(categoryId) });
      toast.success(t("sauceCreated", locale));
    },
    onError: (error) => {
      toast.error(errorMessage(error, t("sauceCreateError", locale)));
    },
  });
}

export function useUpdateCategorySauceMutation(categoryId: string) {
  const qc = useQueryClient();
  const { locale } = useAuth();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCategorySauceInput;
    }) => categorySaucesApi.updateCategorySauce(id, input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: categorySauceKeys(categoryId) });
      toast.success(t("sauceUpdated", locale));
    },
    onError: (error) => {
      toast.error(errorMessage(error, t("sauceUpdateError", locale)));
    },
  });
}

export function useToggleCategorySauceActiveMutation(categoryId: string) {
  const qc = useQueryClient();
  const { locale } = useAuth();
  const key = categorySauceKeys(categoryId);

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      categorySaucesApi.updateCategorySauce(id, { isActive }),
    onMutate: async ({ id, isActive }) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<CategorySauce[]>(key);
      qc.setQueryData<CategorySauce[]>(key, (current) =>
        (current ?? []).map((sauce) =>
          sauce.id === id ? { ...sauce, isActive } : sauce,
        ),
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        qc.setQueryData(key, context.previous);
      }
      toast.error(errorMessage(error, t("sauceUpdateError", locale)));
    },
    onSuccess: async (_data, variables) => {
      await qc.invalidateQueries({ queryKey: key });
      toast.success(
        variables.isActive
          ? t("sauceActive", locale)
          : t("sauceInactive", locale),
      );
    },
  });
}

export function useDeleteCategorySauceMutation(categoryId: string) {
  const qc = useQueryClient();
  const { locale } = useAuth();

  return useMutation({
    mutationFn: (id: string) => categorySaucesApi.deleteCategorySauce(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: categorySauceKeys(categoryId) });
      toast.success(t("sauceDeleted", locale));
    },
    onError: (error) => {
      toast.error(errorMessage(error, t("sauceDeleteError", locale)));
    },
  });
}
