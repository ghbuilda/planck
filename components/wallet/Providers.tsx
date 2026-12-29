"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, darkTheme, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { bsc } from "wagmi/chains";
import { readTheme, type PlanckTheme } from "@/lib/theme";
import { wagmiConfig } from "@/lib/wagmi";

function LocalAvatar({ address, size }: { address: string; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="wallet-avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size / 3),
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
  const [theme, setTheme] = useState<PlanckTheme>("light");

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();
    window.addEventListener("planck-theme", sync);
    return () => window.removeEventListener("planck-theme", sync);
  }, []);

  const rainbow =
    theme === "dark"
      ? darkTheme({
          accentColor: "#8B7CFF",
          accentColorForeground: "#07060d",
          borderRadius: "large",
          fontStack: "system",
          overlayBlur: "small",
        })
      : lightTheme({
          accentColor: "#5B4FE0",
          accentColorForeground: "#FFFFFF",
          borderRadius: "large",
          fontStack: "system",
          overlayBlur: "small",
        });

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={rainbow}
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
