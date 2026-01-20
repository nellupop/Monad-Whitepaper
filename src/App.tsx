import React, { useState } from 'react';
import { motion } from 'framer-motion';
import WalletConnectButton, {
  WalletProvider,
  WalletData,
  ConnectionState,
} from './components/WalletConnectButton';
import './index.css';

/**
 * Custom wallet providers for demonstration
 */
const customProviders: WalletProvider[] = [
  {
    id: 'metamask',
    name: 'MetaMask',
    icon: '🦊',
    color: '#F6851B',
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    icon: '🔗',
    color: '#3B99FC',
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    icon: '🔵',
    color: '#0052FF',
  },
  {
    id: 'phantom',
    name: 'Phantom',
    icon: '👻',
    color: '#AB9FF2',
  },
  {
    id: 'trustwallet',
    name: 'Trust Wallet',
    icon: '🛡️',
    color: '#3375BB',
  },
];

/**
 * Example mock wallet data
 */
const mockWalletData: WalletData = {
  address: '0x1234...5678',
  chainId: 1,
  balance: '1.234 ETH',
  provider: customProviders[0],
};

/**
 * Main App Component
 * 
 * Demonstrates various configurations and use cases of the WalletConnectButton
 */
function App() {
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [connectedWallet, setConnectedWallet] = useState<WalletData | undefined>(undefined);

  /**
   * Handle wallet connection (simulated)
   */
  const handleConnect = async (provider: WalletProvider): Promise<void> => {
    console.log('Connecting to:', provider.name);
    
    // Simulate connection delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    // Simulate successful connection
    setConnectionState('connected');
    setConnectedWallet({
      address: '0x' + Math.random().toString(16).slice(2, 10) + '...' + Math.random().toString(16).slice(2, 6),
      chainId: 1,
      balance: `${Math.random().toFixed(4)} ETH`,
      provider,
    });
    
    console.log('Connected to:', provider.name);
  };

  /**
   * Handle wallet disconnection (simulated)
   */
  const handleDisconnect = async (): Promise<void> => {
    console.log('Disconnecting wallet...');
    
    // Simulate disconnection delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    setConnectionState('disconnected');
    setConnectedWallet(undefined);
    
    console.log('Wallet disconnected');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.5, 0.3, 0.5],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>

      {/* Main content */}
      <div className="relative z-10 container mx-auto px-4 py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-4">
            WalletConnect Button
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            A sophisticated, highly aesthetic wallet connection component featuring
            liquid glass morphism, glowing edges, and smooth animations
          </p>
        </motion.div>

        {/* Button Showcase */}
        <div className="grid gap-12 max-w-4xl mx-auto">
          
          {/* Section 1: Single Provider */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Single Provider
            </h2>
            <p className="text-gray-400 mb-6">
              Basic implementation with a single wallet provider
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={[customProviders[0]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
              />
            </div>
          </motion.div>

          {/* Section 2: Multiple Providers */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Multiple Providers
            </h2>
            <p className="text-gray-400 mb-6">
              Dropdown menu with multiple wallet options
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={customProviders}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="lg"
              />
            </div>
          </motion.div>

          {/* Section 3: Size Variants */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Size Variants
            </h2>
            <p className="text-gray-400 mb-6">
              Available in small, medium, and large sizes
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <WalletConnectButton
                providers={[customProviders[1]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="sm"
              />
              <WalletConnectButton
                providers={[customProviders[1]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
              />
              <WalletConnectButton
                providers={[customProviders[1]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="lg"
              />
            </div>
          </motion.div>

          {/* Section 4: Custom Theme */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Custom Theme
            </h2>
            <p className="text-gray-400 mb-6">
              Customize colors to match your brand
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={[customProviders[2]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
                theme={{
                  primary: '#ec4899',
                  secondary: '#f472b6',
                  accent: '#db2777',
                }}
              />
              <WalletConnectButton
                providers={[customProviders[3]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
                theme={{
                  primary: '#10b981',
                  secondary: '#34d399',
                  accent: '#059669',
                }}
              />
            </div>
          </motion.div>

          {/* Section 5: Connected State */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Connected State
            </h2>
            <p className="text-gray-400 mb-6">
              Shows wallet address with disconnect functionality
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={[customProviders[0]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="lg"
                walletData={connectedWallet}
                showFullAddress={false}
              />
            </div>
            
            {/* Wallet info display */}
            {connectedWallet && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-6 p-4 rounded-xl bg-white/5 border border-white/10"
              >
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Provider:</span>
                    <span className="ml-2 text-white font-medium">
                      {connectedWallet.provider.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Address:</span>
                    <span className="ml-2 text-white font-medium">
                      {connectedWallet.address}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Chain ID:</span>
                    <span className="ml-2 text-white font-medium">
                      {connectedWallet.chainId}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Balance:</span>
                    <span className="ml-2 text-white font-medium">
                      {connectedWallet.balance}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Section 6: Full Address Display */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Full Address Display
            </h2>
            <p className="text-gray-400 mb-6">
              Option to show complete wallet address
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={[customProviders[0]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
                walletData={{
                  address: '0x1234567890abcdef1234567890abcdef12345678',
                  provider: customProviders[0],
                }}
                showFullAddress={true}
              />
            </div>
          </motion.div>

          {/* Section 7: Pre-filled State */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Pre-filled Connected State
            </h2>
            <p className="text-gray-400 mb-6">
              Initialize button with already connected wallet
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={[customProviders[1]]}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="lg"
                initialState="connected"
                walletData={mockWalletData}
                showFullAddress={false}
              />
            </div>
          </motion.div>

          {/* Section 8: Accessibility Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.6 }}
            className="glass-card rounded-2xl p-8"
          >
            <h2 className="text-2xl font-semibold text-white mb-2">
              Accessibility Features
            </h2>
            <p className="text-gray-400 mb-6">
              Full keyboard navigation and ARIA support (try Tab and Enter)
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <WalletConnectButton
                providers={customProviders}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                size="md"
                ariaLabel="Connect your Web3 wallet"
              />
            </div>
          </motion.div>

        </div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="text-center mt-16 text-gray-400"
        >
          <p>
            Built with React, TypeScript, Tailwind CSS, and Framer Motion
          </p>
          <p className="mt-2 text-sm">
            Ready for Web3 integration with ethers.js and wagmi
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default App;
