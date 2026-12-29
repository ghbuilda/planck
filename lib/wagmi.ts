"use client";

import { connectorsForWallets, type Wallet } from "@rainbow-me/rainbowkit";
import { bsc, bscTestnet } from "wagmi/chains";
import { createConfig, http, injected } from "wagmi";

type FlaggedProvider = {
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  providers?: FlaggedProvider[];
};

function browserWindow() {
  return typeof window === "undefined" ? undefined : window;
}

function providers(): FlaggedProvider[] {
  const ethereum = browserWindow()?.ethereum as FlaggedProvider | undefined;
  if (!ethereum) return [];
  if (Array.isArray(ethereum.providers) && ethereum.providers.length > 0) return ethereum.providers;
  return [ethereum];
}

function findProvider(match: (provider: FlaggedProvider) => boolean) {
  return providers().find(match);
}

function icon(mark: string, background: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${background}"/><text x="16" y="21" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="12">${mark}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function injectedWallet(options: {
  id: string;
  name: string;
  mark: string;
  background: string;
  installed: () => boolean;
  target?: NonNullable<Parameters<typeof injected>[0]>["target"];
}): () => Wallet {
  return () => ({
    id: options.id,
    name: options.name,
    iconUrl: icon(options.mark, options.background),
    iconBackground: options.background,
    installed: options.installed() ? true : undefined,
    createConnector: (walletDetails) => {
      const connector = injected(options.target ? { target: options.target } : undefined);
      return (config) => ({
        ...connector(config),
        ...walletDetails,
      });
    },
  });
}

const metaMaskInjected = injectedWallet({
  id: "metaMask",
  name: "MetaMask",
  mark: "M",
  background: "#E2761B",
  installed: () => Boolean(findProvider((provider) => Boolean(provider.isMetaMask) && !provider.isRabby)),
  target: {
    id: "metaMask",
    name: "MetaMask",
    provider: () => findProvider((provider) => Boolean(provider.isMetaMask) && !provider.isRabby) as never,
  },
});

const rabbyInjected = injectedWallet({
  id: "rabby",
  name: "Rabby",
  mark: "R",
  background: "#7084FF",
  installed: () => Boolean(findProvider((provider) => Boolean(provider.isRabby))),
  target: {
    id: "rabby",
    name: "Rabby",
    provider: () => findProvider((provider) => Boolean(provider.isRabby)) as never,
  },
});

const genericInjected = injectedWallet({
  id: "injected",
  name: "Browser wallet",
  mark: "W",
  background: "#8B7CFF",
  installed: () => providers().length > 0,
});

export const wagmiConfig = createConfig({
  chains: [bsc, bscTestnet],
  connectors: connectorsForWallets(
    [
      {
        groupName: "Browser wallets",
        wallets: [metaMaskInjected, rabbyInjected, genericInjected],
      },
    ],
    {
      appName: "Planck",
      appDescription: "Prove the profit. Keep the book closed.",
      projectId: "",
    },
  ),
  transports: {
    [bsc.id]: http("https://bsc-dataseed.bnbchain.org"),
    [bscTestnet.id]: http("https://bsc-testnet-dataseed.bnbchain.org"),
  },
  ssr: true,
  multiInjectedProviderDiscovery: false,
});
