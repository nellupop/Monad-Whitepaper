export const env = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  socketUrl: import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000',
  chainId: Number(import.meta.env.VITE_CHAIN_ID || 5042002),
  rpcUrl: import.meta.env.VITE_RPC_URL || 'https://arc-testnet.drpc.org',
  contractAddress:
    (import.meta.env.VITE_AUCTION_CONTRACT_ADDRESS as string) ||
    '0x89b11EaF4F2F8d4C1252561Fa967BB30EbB2488b',
  explorerBaseUrl: import.meta.env.VITE_EXPLORER_BASE_URL || 'https://arc-testnet.blockscout.com',
  walletConnectProjectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined
};
