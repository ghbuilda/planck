"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { bsc } from "wagmi/chains";
import { wagmiConfig } from "@/lib/wagmi";

function LocalAvatar({ address, size }: { address: string; size: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#171c33",
        color: "#c4b8ff",
        fontSize: Math.max(10, size / 3),
        border: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      {address.slice(2, 4).toUpperCase()}
    </span>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  );

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={darkTheme({
            accentColor: "#8B7CFF",
            accentColorForeground: "#07060d",
            borderRadius: "large",
            fontStack: "system",
            overlayBlur: "small",
          })}
          initialChain={bsc}
          showRecentTransactions={false}
          avatar={LocalAvatar}
          appInfo={{ appName: "Planck", learnMoreUrl: "/docs" }}
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
