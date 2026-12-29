export {};

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      isRabby?: boolean;
      isCoinbaseWallet?: boolean;
      providers?: Window["ethereum"][];
      request: (args: { method: string; params?: unknown }) => Promise<unknown>;
    };
  }
}
