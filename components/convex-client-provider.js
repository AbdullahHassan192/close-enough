"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { createContext, useContext, useMemo } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const ConvexStatusContext = createContext({ isConfigured: Boolean(convexUrl) });

export function useConvexStatus() {
  return useContext(ConvexStatusContext);
}

export default function ConvexClientProvider({ children }) {
  const client = useMemo(() => {
    if (!convexUrl) return null;
    try {
      return new ConvexReactClient(convexUrl);
    } catch (e) {
      console.warn("Convex React Client initialization error:", e);
      return null;
    }
  }, []);

  const contextValue = useMemo(() => ({ isConfigured: Boolean(client) }), [client]);

  if (!client) {
    return (
      <ConvexStatusContext.Provider value={contextValue}>
        {children}
      </ConvexStatusContext.Provider>
    );
  }

  return (
    <ConvexStatusContext.Provider value={contextValue}>
      <ConvexProvider client={client}>{children}</ConvexProvider>
    </ConvexStatusContext.Provider>
  );
}
