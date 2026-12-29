export type PlanckToken = {
  assetId: string;
  symbol: string;
  decimals: number;
  blockchain: string;
  price: number | null;
  contractAddress: string | null;
};

export const BSC_USDT = "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near";
export const BSC_USDC = "nep141:bnb-0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d.omdep.near";
export const BSC_BNB = "nep141:bnb.omdep.near";

export const FEATURED_BSC_ASSETS = [BSC_BNB, BSC_USDT, BSC_USDC] as const;

export function isDeprecated(token: { symbol?: string; assetId?: string }) {
  return Boolean(token.symbol?.includes("DEPRECATED") || token.assetId?.startsWith("nep245:"));
}

export function filterTradableTokens(tokens: PlanckToken[]) {
  return tokens.filter((token) => !isDeprecated(token));
}

export function bscTokens(tokens: PlanckToken[]) {
  return filterTradableTokens(tokens).filter((token) => token.blockchain === "bsc");
}
