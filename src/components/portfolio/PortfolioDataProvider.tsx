"use client";

import React, { createContext, useContext } from "react";
import { usePortfolioData, type LivePortfolioData } from "./usePortfolioData";

const PortfolioDataContext = createContext<LivePortfolioData | null>(null);

export function PortfolioDataProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: LivePortfolioData;
}) {
  const data = usePortfolioData(initialData);
  return (
    <PortfolioDataContext.Provider value={data}>
      {children}
    </PortfolioDataContext.Provider>
  );
}

export function usePortfolioContext(): LivePortfolioData {
  const ctx = useContext(PortfolioDataContext);
  if (!ctx) {
    throw new Error("usePortfolioContext must be used inside PortfolioDataProvider");
  }
  return ctx;
}
