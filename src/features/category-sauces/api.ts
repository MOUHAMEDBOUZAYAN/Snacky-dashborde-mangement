import { api } from "@/lib/api";

import type {
  CategorySauce,
  CreateCategorySauceInput,
  UpdateCategorySauceInput,
} from "./types";

interface CategoryOptionsResponse {
  sizes: unknown[];
  sauces: CategorySauce[];
  extras: unknown[];
}

export async function fetchCategorySauces(
  categoryId: string,
): Promise<CategorySauce[]> {
  const { data } = await api.get<CategoryOptionsResponse>(
    `/menu/categories/${categoryId}/options`,
    { params: { all: true } },
  );
  return data.sauces;
}

export async function createCategorySauce(
  input: CreateCategorySauceInput,
): Promise<CategorySauce> {
  const { data } = await api.post<CategorySauce>("/menu/sauces", {
    ...input,
    priceDelta: 0,
  });
  return data;
}

export async function updateCategorySauce(
  id: string,
  input: UpdateCategorySauceInput,
): Promise<CategorySauce> {
  const { data } = await api.patch<CategorySauce>(
    `/menu/sauces/${id}`,
    input,
  );
  return data;
}

export async function deleteCategorySauce(
  id: string,
): Promise<{ id: string; deleted: boolean }> {
  const { data } = await api.delete<{ id: string; deleted: boolean }>(
    `/menu/sauces/${id}`,
  );
  return data;
}
