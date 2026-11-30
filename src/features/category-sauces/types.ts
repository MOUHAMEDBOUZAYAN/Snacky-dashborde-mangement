export interface CategorySauce {
  id: string;
  categoryId: string | null;
  name: string;
  isActive: boolean;
  sortOrder: number;
  priceDelta: number;
}

export interface CreateCategorySauceInput {
  categoryId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export type UpdateCategorySauceInput = Partial<{
  name: string;
  sortOrder: number;
  isActive: boolean;
}>;
