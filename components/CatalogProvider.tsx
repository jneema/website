"use client";

import { createContext, useContext } from "react";
import type { Product } from "@/lib/data";

// Current products for client pages that price the cart (cart, checkout).
// Supplied by those routes' server layouts, since the catalogue lives in the database.
const CatalogContext = createContext<Product[]>([]);

export function CatalogProvider({
  products,
  children,
}: {
  products: Product[];
  children: React.ReactNode;
}) {
  return (
    <CatalogContext.Provider value={products}>
      {children}
    </CatalogContext.Provider>
  );
}

export const useCatalog = () => useContext(CatalogContext);
