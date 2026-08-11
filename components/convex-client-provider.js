"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { createContext, useContext, useMemo } from "react";

const ConvexStatusContext = createContext({ isConfigured: false });

export function useConvexStatus() {
  return useContext(ConvexStatusContext);
}

export default function ConvexClientProvider({ children }) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

  const client = useMemo(() => {
    if (!convexUrl) {
      console.warn("Convex React Client: NEXT_PUBLIC_CONVEX_URL is not defined.");
      return null;
    }
    const cleanUrl = convexUrl.trim().replace(/\/+$/, "");
    try {
      return new ConvexReactClient(cleanUrl);
    } catch (e) {
      console.error("Convex React Client initialization error:", e);
      return null;
    }
  }, [convexUrl]);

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

