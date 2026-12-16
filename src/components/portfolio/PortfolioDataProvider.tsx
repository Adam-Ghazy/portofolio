"use client";

import React, { createContext, useContext } from "react";
import { usePortfolioData, type LivePortfolioData } from "./usePortfolioData";

const PortfolioDataContext = createContext<LivePortfolioData | null>(null);

export function PortfolioDataProvider({ children }: { children: React.ReactNode }) {
  const data = usePortfolioData();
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
