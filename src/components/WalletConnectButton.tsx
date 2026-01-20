import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import '../styles/glassmorphism.css';

/**
 * Wallet connection states
 */
export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Wallet provider type
 */
export interface WalletProvider {
  id: string;
  name: string;
  icon: string;
  color: string;
}

/**
 * Wallet data interface
 */
export interface WalletData {
  address: string;
  chainId?: number;
  balance?: string;
  provider: WalletProvider;
}

/**
 * Props for WalletConnectButton component
 */
export interface WalletConnectButtonProps {
  /**
   * Callback when wallet connection is initiated
   */
  onConnect?: (provider: WalletProvider) => Promise<void>;
  /**
   * Callback when wallet is disconnected
   */
  onDisconnect?: () => Promise<void>;
  /**
   * Initial connection state
   */
  initialState?: ConnectionState;
  /**
   * Currently connected wallet data
   */
  walletData?: WalletData;
  /**
   * Available wallet providers
   */
  providers?: WalletProvider[];
  /**
   * Custom theme colors
   */
  theme?: {
    primary?: string;
    secondary?: string;
    accent?: string;
  };
  /**
   * Button size variant
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Whether to show full address (vs truncated)
   */
  showFullAddress?: boolean;
  /**
   * Custom class name
   */
  className?: string;
  /**
   * Custom styles
   */
  style?: React.CSSProperties;
  /**
   * Disabled state
   */
  disabled?: boolean;
  /**
   * ARIA label for accessibility
   */
  ariaLabel?: string;
}

/**
 * Default wallet providers
 */
const DEFAULT_PROVIDERS: WalletProvider[] = [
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
];

/**
 * Size configurations
 */
const SIZE_CONFIGS = {
  sm: {
    padding: 'px-3 py-1.5',
    fontSize: 'text-sm',
    iconSize: 'w-4 h-4',
  },
  md: {
    padding: 'px-5 py-2.5',
    fontSize: 'text-base',
    iconSize: 'w-5 h-5',
  },
  lg: {
    padding: 'px-6 py-3',
    fontSize: 'text-lg',
    iconSize: 'w-6 h-6',
  },
};

/**
 * WalletConnectButton Component
 * 
 * A sophisticated, highly aesthetic wallet connection button featuring:
 * - Liquid glass morphism effect
 * - Glowing edges with pulse animations
 * - Smooth hover and click effects
 * - Multi-wallet support
 * - Connection status indicators
 * - Fully accessible with keyboard navigation
 * - TypeScript support with comprehensive typing
 * 
 * @example
 * ```tsx
 * <WalletConnectButton
 *   onConnect={handleConnect}
 *   onDisconnect={handleDisconnect}
 *   providers={walletProviders}
 *   size="lg"
 *   theme={{ primary: '#6366f1', secondary: '#8b5cf6', accent: '#ec4899' }}
 * />
 * ```
 */
export const WalletConnectButton: React.FC<WalletConnectButtonProps> = ({
  onConnect,
  onDisconnect,
  initialState = 'disconnected',
  walletData,
  providers = DEFAULT_PROVIDERS,
  theme = {},
  size = 'md',
  showFullAddress = false,
  className = '',
  style,
  disabled = false,
  ariaLabel,
}) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(initialState);
  const [showProviders, setShowProviders] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const mergedTheme = {
    primary: theme.primary || '#6366f1',
    secondary: theme.secondary || '#8b5cf6',
    accent: theme.accent || '#ec4899',
  };

  const sizeConfig = SIZE_CONFIGS[size];

  /**
   * Handle wallet connection
   */
  const handleConnect = useCallback(
    async (provider: WalletProvider) => {
      if (connectionState === 'connecting' || connectionState === 'connected') return;

      setConnectionState('connecting');
      setError(null);
      setShowProviders(false);

      try {
        if (onConnect) {
          await onConnect(provider);
        }
        setConnectionState('connected');
      } catch (err) {
        setConnectionState('error');
        setError(err instanceof Error ? err.message : 'Connection failed');
        setTimeout(() => setConnectionState('disconnected'), 3000);
      }
    },
    [connectionState, onConnect]
  );

  /**
   * Handle wallet disconnection
   */
  const handleDisconnect = useCallback(async () => {
    if (connectionState === 'connecting') return;

    setConnectionState('disconnected');
    setError(null);

    try {
      if (onDisconnect) {
        await onDisconnect();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disconnect failed');
      setTimeout(() => setError(null), 3000);
    }
  }, [connectionState, onDisconnect]);

  /**
   * Handle ripple effect on click
   */
  const createRipple = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const ripple = document.createElement('span');
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;

    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.className = 'ripple';

    button.appendChild(ripple);

    setTimeout(() => ripple.remove(), 600);
  }, []);

  /**
   * Format wallet address for display
   */
  const formatAddress = useCallback(
    (address: string): string => {
      if (showFullAddress) return address;
      return `${address.slice(0, 6)}...${address.slice(-4)}`;
    },
    [showFullAddress]
  );

  /**
   * Get button text based on state
   */
  const getButtonText = useCallback((): string => {
    switch (connectionState) {
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return walletData ? formatAddress(walletData.address) : 'Connected';
      case 'error':
        return 'Connection Failed';
      default:
        return 'Connect Wallet';
    }
  }, [connectionState, walletData, formatAddress]);

  /**
   * Get button icon
   */
  const getButtonIcon = useCallback((): React.ReactNode => {
    switch (connectionState) {
      case 'connecting':
        return <span className="connection-spinner" />;
      case 'connected':
        return walletData ? (
          <span
            className="wallet-icon-hover inline-flex items-center justify-center"
            style={{ color: walletData.provider.color }}
          >
            {walletData.provider.icon}
          </span>
        ) : null;
      case 'error':
        return <span className="text-red-400">⚠️</span>;
      default:
        return <span className="wallet-icon-hover inline-flex">🔗</span>;
    }
  }, [connectionState, walletData]);

  /**
   * Handle keyboard events for accessibility
   */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Escape' && showProviders) {
        setShowProviders(false);
      }
    },
    [showProviders]
  );

  /**
   * Close provider dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
        setShowProviders(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative inline-block ${className}`} style={style}>
      {/* Main Button */}
      <motion.button
        ref={buttonRef}
        onClick={(e) => {
          createRipple(e);
          if (connectionState === 'connected') {
            handleDisconnect();
          } else if (connectionState === 'disconnected') {
            if (providers.length === 1) {
              handleConnect(providers[0]);
            } else {
              setShowProviders(!showProviders);
            }
          }
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled || connectionState === 'connecting'}
        aria-label={
          ariaLabel ||
          (connectionState === 'connected' ? 'Disconnect wallet' : 'Connect wallet')
        }
        aria-expanded={showProviders}
        aria-haspopup={providers.length > 1}
        className={`
          liquid-glass
          glowing-edge
          inner-reflection
          hover-scale
          press-effect
          focus-ring
          state-transition
          relative
          overflow-hidden
          rounded-2xl
          ${sizeConfig.padding}
          ${sizeConfig.fontSize}
          font-semibold
          text-white
          ${connectionState === 'connecting' ? 'cursor-wait' : 'cursor-pointer'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          flex
          items-center
          gap-3
          select-none
        `}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        style={{
          '--tw-ring-color': mergedTheme.primary,
        } as React.CSSProperties}
      >
        {/* Status indicator */}
        <AnimatePresence mode="wait">
          {connectionState === 'connected' && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="status-glow w-2 h-2 rounded-full bg-green-400"
              style={{ color: '#4ade80' }}
            />
          )}
          {connectionState === 'error' && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="status-glow w-2 h-2 rounded-full bg-red-400"
              style={{ color: '#f87171' }}
            />
          )}
        </AnimatePresence>

        {/* Icon */}
        <AnimatePresence mode="wait">
          <motion.span
            key={`icon-${connectionState}`}
            initial={{ opacity: 0, rotate: -180 }}
            animate={{ opacity: 1, rotate: 0 }}
            exit={{ opacity: 0, rotate: 180 }}
            transition={{ duration: 0.3 }}
            className={sizeConfig.iconSize}
          >
            {getButtonIcon()}
          </motion.span>
        </AnimatePresence>

        {/* Text */}
        <AnimatePresence mode="wait">
          <motion.span
            key={`text-${connectionState}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="whitespace-nowrap"
          >
            {getButtonText()}
          </motion.span>
        </AnimatePresence>

        {/* Dropdown arrow for multiple providers */}
        {providers.length > 1 && connectionState === 'disconnected' && (
          <motion.span
            animate={{ rotate: showProviders ? 180 : 0 }}
            transition={{ duration: 0.3 }}
            className="ml-1 opacity-60"
          >
            ▼
          </motion.span>
        )}
      </motion.button>

      {/* Provider Dropdown */}
      <AnimatePresence>
        {showProviders && providers.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="
              glass-card
              absolute
              top-full
              left-0
              mt-2
              min-w-full
              rounded-xl
              overflow-hidden
              z-50
            "
          >
            {providers.map((provider, index) => (
              <motion.button
                key={provider.id}
                onClick={() => handleConnect(provider)}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="
                  w-full
                  flex
                  items-center
                  gap-3
                  px-4
                  py-3
                  hover:bg-white/10
                  transition-colors
                  focus:outline-none
                  focus:bg-white/10
                  text-white
                  first:border-t-0
                  border-t
                  border-white/10
                "
                style={{ '--hover-bg': `${provider.color}20` } as React.CSSProperties}
              >
                <span
                  className={sizeConfig.iconSize}
                  style={{ color: provider.color }}
                >
                  {provider.icon}
                </span>
                <span className="font-medium">{provider.name}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Tooltip */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="
              absolute
              top-full
              left-1/2
              -translate-x-1/2
              mt-2
              px-3
              py-1.5
              rounded-lg
              bg-red-500/80
              backdrop-blur-sm
              text-white
              text-sm
              whitespace-nowrap
              z-50
            "
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WalletConnectButton;
