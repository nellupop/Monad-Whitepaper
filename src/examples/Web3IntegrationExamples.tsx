/**
 * Web3 Integration Examples for WalletConnectButton
 * 
 * This file demonstrates how to integrate the WalletConnectButton
 * with popular Web3 libraries like wagmi, ethers.js, and viem.
 */

import { WalletConnectButton, WalletProvider, WalletData } from '../components/WalletConnectButton';

/**
 * ============================================
 * WAGMI INTEGRATION EXAMPLE
 * ============================================
 * 
 * Install wagmi: npm install wagmi viem @tanstack/react-query
 * 
 * This example shows how to use WalletConnectButton with wagmi
 * for a full React Query + Web3 experience.
 */

/*
import { useConnect, useDisconnect, useAccount, useBalance } from 'wagmi';
import { mainnet, polygon, arbitrum } from 'wagmi/chains';

export function WagmiExample() {
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { address, isConnected, chain } = useAccount();
  const { data: balance } = useBalance({ address });

  // Map wagmi connectors to our WalletProvider format
  const providers: WalletProvider[] = connectors
    .filter(connector => connector.ready)
    .map(connector => ({
      id: connector.id,
      name: connector.name,
      icon: getWalletIcon(connector.id),
      color: getWalletColor(connector.id),
    }));

  const handleConnect = async (provider: WalletProvider): Promise<void> => {
    const connector = connectors.find(c => c.id === provider.id);
    if (connector) {
      await connect({ connector });
    }
  };

  const handleDisconnect = async (): Promise<void> => {
    disconnect();
  };

  const walletData: WalletData | undefined = isConnected && address ? {
    address,
    chainId: chain?.id,
    balance: balance ? `${Number(balance.formatted).toFixed(4)} ${balance.symbol}` : undefined,
    provider: providers[0] || providers[0],
  } : undefined;

  return (
    <WalletConnectButton
      providers={providers}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      walletData={walletData}
      disabled={isPending}
    />
  );
}
*/

/**
 * ============================================
 * ETHERS.JS INTEGRATION EXAMPLE
 * ============================================
 * 
 * Install ethers: npm install ethers
 * 
 * This example shows how to use WalletConnectButton
 * with ethers.js for direct Web3 provider integration.
 */

/*
import { ethers, BrowserProvider } from 'ethers';

export function EthersExample() {
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [walletData, setWalletData] = useState<WalletData | undefined>();
  const providerRef = useRef<BrowserProvider | null>(null);

  const handleConnect = async (selectedProvider: WalletProvider): Promise<void> => {
    try {
      setConnectionState('connecting');

      // Check if MetaMask is installed
      if (!window.ethereum) {
        throw new Error('Please install MetaMask to use this feature');
      }

      // Create ethers provider
      const provider = new BrowserProvider(window.ethereum);
      providerRef.current = provider;

      // Request account access
      await provider.send('eth_requestAccounts', []);

      // Get signer and address
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // Get network
      const network = await provider.getNetwork();

      // Get balance
      const balance = await provider.getBalance(address);
      const formattedBalance = ethers.formatEther(balance);

      setWalletData({
        address,
        chainId: Number(network.chainId),
        balance: `${parseFloat(formattedBalance).toFixed(4)} ETH`,
        provider: selectedProvider,
      });

      setConnectionState('connected');

      // Listen for account changes
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

    } catch (error) {
      console.error('Connection failed:', error);
      setConnectionState('error');
      setTimeout(() => setConnectionState('disconnected'), 3000);
    }
  };

  const handleDisconnect = async (): Promise<void> => {
    setConnectionState('disconnected');
    setWalletData(undefined);
    providerRef.current = null;

    // Clean up event listeners
    if (window.ethereum) {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    }
  };

  const handleAccountsChanged = (accounts: string[]) => {
    if (accounts.length === 0) {
      handleDisconnect();
    } else if (walletData) {
      setWalletData({
        ...walletData,
        address: accounts[0],
      });
    }
  };

  const handleChainChanged = () => {
    // Reload page on chain change (MetaMask recommendation)
    window.location.reload();
  };

  const providers: WalletProvider[] = [
    {
      id: 'metamask',
      name: 'MetaMask',
      icon: '🦊',
      color: '#F6851B',
    },
  ];

  return (
    <WalletConnectButton
      providers={providers}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      walletData={walletData}
      connectionState={connectionState}
    />
  );
}
*/

/**
 * ============================================
 * VIEM INTEGRATION EXAMPLE
 * ============================================
 * 
 * Install viem: npm install viem
 * 
 * This example shows how to use WalletConnectButton
 * with viem for a lightweight Web3 experience.
 */

/*
import { createWalletClient, custom, http, publicActions } from 'viem';
import { mainnet } from 'viem/chains';

export function ViemExample() {
  const [walletClient, setWalletClient] = useState<any>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [walletData, setWalletData] = useState<WalletData | undefined>();

  const handleConnect = async (selectedProvider: WalletProvider): Promise<void> => {
    try {
      setConnectionState('connecting');

      if (!window.ethereum) {
        throw new Error('No Ethereum wallet found');
      }

      // Create wallet client with viem
      const client = createWalletClient({
        chain: mainnet,
        transport: custom(window.ethereum),
      }).extend(publicActions);

      // Get accounts
      const [address] = await client.requestAddresses();

      // Get balance
      const balance = await client.getBalance({ address });

      setWalletData({
        address,
        chainId: mainnet.id,
        balance: `${Number(balance) / 1e18} ETH`,
        provider: selectedProvider,
      });

      setWalletClient(client);
      setConnectionState('connected');

    } catch (error) {
      console.error('Connection failed:', error);
      setConnectionState('error');
      setTimeout(() => setConnectionState('disconnected'), 3000);
    }
  };

  const handleDisconnect = async (): Promise<void> => {
    setConnectionState('disconnected');
    setWalletData(undefined);
    setWalletClient(null);
  };

  const providers: WalletProvider[] = [
    {
      id: 'metamask',
      name: 'MetaMask',
      icon: '🦊',
      color: '#F6851B',
    },
  ];

  return (
    <WalletConnectButton
      providers={providers}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      walletData={walletData}
      connectionState={connectionState}
    />
  );
}
*/

/**
 * ============================================
 * MOCK CONNECTION FOR TESTING
 * ============================================
 * 
 * Use this example for testing without actual Web3 integration
 */

export function MockConnectionExample() {
  const [connectionState, setConnectionState] = useState<any>('disconnected');
  const [walletData, setWalletData] = useState<WalletData | undefined>();

  const providers: WalletProvider[] = [
    { id: 'metamask', name: 'MetaMask', icon: '🦊', color: '#F6851B' },
    { id: 'walletconnect', name: 'WalletConnect', icon: '🔗', color: '#3B99FC' },
    { id: 'coinbase', name: 'Coinbase', icon: '🔵', color: '#0052FF' },
  ];

  const handleConnect = async (provider: WalletProvider): Promise<void> => {
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Generate mock address
    const mockAddress = '0x' + Math.random().toString(16).slice(2, 10) + '...' + 
                      Math.random().toString(16).slice(2, 6);

    setWalletData({
      address: mockAddress,
      chainId: 1,
      balance: `${Math.random().toFixed(4)} ETH`,
      provider,
    });

    setConnectionState('connected');
  };

  const handleDisconnect = async (): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    setConnectionState('disconnected');
    setWalletData(undefined);
  };

  return (
    <WalletConnectButton
      providers={providers}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
      walletData={walletData}
    />
  );
}

/**
 * ============================================
 * UTILITY FUNCTIONS
 * ============================================
 */

/**
 * Get wallet icon based on provider ID
 */
export function getWalletIcon(providerId: string): string {
  const icons: Record<string, string> = {
    'injected': '🦊',
    'metaMask': '🦊',
    'walletConnect': '🔗',
    'coinbaseWallet': '🔵',
    'coinbase': '🔵',
    'phantom': '👻',
    'trust': '🛡️',
    'trustWallet': '🛡️',
  };
  return icons[providerId] || '🔐';
}

/**
 * Get wallet color based on provider ID
 */
export function getWalletColor(providerId: string): string {
  const colors: Record<string, string> = {
    'injected': '#F6851B',
    'metaMask': '#F6851B',
    'walletConnect': '#3B99FC',
    'coinbaseWallet': '#0052FF',
    'coinbase': '#0052FF',
    'phantom': '#AB9FF2',
    'trust': '#3375BB',
    'trustWallet': '#3375BB',
  };
  return colors[providerId] || '#6366f1';
}

/**
 * Format address for display
 */
export function formatAddress(address: string, length: number = 4): string {
  if (!address) return '';
  return `${address.slice(0, 2 + length)}...${address.slice(-length)}`;
}

/**
 * Format balance for display
 */
export function formatBalance(balance: string | bigint, decimals: number = 4): string {
  if (typeof balance === 'bigint') {
    balance = (Number(balance) / 1e18).toString();
  }
  return parseFloat(balance).toFixed(decimals);
}

/**
 * Validate Ethereum address
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Truncate text in the middle
 */
export function truncateMiddle(text: string, startLength: number = 6, endLength: number = 4): string {
  if (!text || text.length <= startLength + endLength) return text;
  return `${text.slice(0, startLength)}...${text.slice(-endLength)}`;
}

/**
 * Get chain name by chain ID
 */
export function getChainName(chainId: number): string {
  const chains: Record<number, string> = {
    1: 'Ethereum',
    5: 'Goerli',
    11155111: 'Sepolia',
    137: 'Polygon',
    80001: 'Mumbai',
    42161: 'Arbitrum',
    421613: 'Arbitrum Goerli',
    10: 'Optimism',
    420: 'Optimism Goerli',
    56: 'BSC',
    97: 'BSC Testnet',
  };
  return chains[chainId] || `Chain ${chainId}`;
}

/**
 * Export all examples
 */
export default {
  // Uncomment the actual implementations when you have the dependencies
  // WagmiExample,
  // EthersExample,
  // ViemExample,
  MockConnectionExample,
  getWalletIcon,
  getWalletColor,
  formatAddress,
  formatBalance,
  isValidAddress,
  truncateMiddle,
  getChainName,
};
