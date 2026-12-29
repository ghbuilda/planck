"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export function ConnectWallet() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openConnectModal, mounted }) => {
        const ready = mounted;
        const connected = ready && account && chain;
        return (
          <div className="wallet-cluster" aria-hidden={!ready}>
            <span className="network-pill">BNB Chain</span>
            {connected ? (
              <button type="button" className="btn btn-ghost wallet-btn" onClick={openAccountModal}>
                {account.displayName}
              </button>
            ) : (
              <button type="button" className="btn btn-primary wallet-btn" onClick={openConnectModal}>
                Connect wallet
              </button>
            )}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
