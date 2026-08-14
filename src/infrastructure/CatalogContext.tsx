import React, { createContext, useContext, useMemo, useState } from 'react';
import type { CatalogItem } from './catalog';
import { initialCatalog } from './catalog';

type CatalogContextValue = {
  products: CatalogItem[];
  updatePrice: (id: number, price: number) => void;
};

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<CatalogItem[]>(initialCatalog);

  const updatePrice = (id: number, price: number) => {
    setProducts((current) => current.map((item) => (item.id === id ? { ...item, price } : item)));
  };

  const value = useMemo(() => ({ products, updatePrice }), [products]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog debe usarse dentro de CatalogProvider');
  }
  return context;
}
