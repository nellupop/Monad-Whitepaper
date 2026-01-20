# WalletConnect Button - Liquid Glass Effect

A sophisticated, highly aesthetic React + TypeScript wallet connection component featuring advanced visual effects including liquid glass morphism, glowing edges, and smooth animations.

## Features

- ✨ **Liquid Glass Morphism** - Frosted glass effect with backdrop blur and semi-transparent backgrounds
- 🌟 **Glowing Edges** - Neon glow effect that pulses with subtle animations
- 🎨 **Smooth Hover Effects** - Scale transitions, color shifts, and enhanced glow on hover
- 🔄 **Connect Animation** - Smooth connection animations and ripple effects
- 💼 **Multi-wallet Support** - MetaMask, WalletConnect, Coinbase, Phantom, Trust Wallet, and more
- 📱 **Responsive Design** - Works seamlessly on mobile and desktop
- ♿ **Accessible** - Full ARIA labels and keyboard navigation support
- 🎯 **TypeScript** - Fully typed with comprehensive interfaces
- ⚡ **Performance** - Optimized with Framer Motion for smooth 60fps animations
- 🎨 **Customizable** - Prop-based customization for colors, sizes, and animations

## Installation

```bash
npm install react framer-motion
```

## Quick Start

```tsx
import WalletConnectButton from './components/WalletConnectButton';

function App() {
  const handleConnect = async (provider) => {
    // Your wallet connection logic here
    // Compatible with ethers.js, wagmi, etc.
  };

  return (
    <WalletConnectButton
      onConnect={handleConnect}
      size="lg"
    />
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onConnect` | `(provider: WalletProvider) => Promise<void>` | - | Callback when wallet connection is initiated |
| `onDisconnect` | `() => Promise<void>` | - | Callback when wallet is disconnected |
| `initialState` | `'disconnected' \| 'connecting' \| 'connected' \| 'error'` | `'disconnected'` | Initial connection state |
| `walletData` | `WalletData` | - | Currently connected wallet data |
| `providers` | `WalletProvider[]` | MetaMask, WalletConnect, Coinbase | Available wallet providers |
| `theme` | `{ primary?: string, secondary?: string, accent?: string }` | - | Custom theme colors |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size variant |
| `showFullAddress` | `boolean` | `false` | Show full address instead of truncated |
| `className` | `string` | `''` | Custom class name |
| `style` | `React.CSSProperties` | - | Custom inline styles |
| `disabled` | `boolean` | `false` | Disabled state |
| `ariaLabel` | `string` | - | Custom ARIA label |

## Types

### WalletProvider

```typescript
interface WalletProvider {
  id: string;           // Unique identifier
  name: string;         // Display name
  icon: string;         // Emoji or SVG path
  color: string;        // Brand color
}
```

### WalletData

```typescript
interface WalletData {
  address: string;       // Wallet address
  chainId?: number;     // Connected chain ID
  balance?: string;      // Token balance
  provider: WalletProvider;
}
```

## Examples

### Basic Usage

```tsx
<WalletConnectButton onConnect={handleConnect} />
```

### Single Provider

```tsx
<WalletConnectButton
  providers={[{
    id: 'metamask',
    name: 'MetaMask',
    icon: '🦊',
    color: '#F6851B',
  }]}
  onConnect={handleConnect}
/>
```

### Multiple Providers with Dropdown

```tsx
<WalletConnectButton
  providers={[
    { id: 'metamask', name: 'MetaMask', icon: '🦊', color: '#F6851B' },
    { id: 'walletconnect', name: 'WalletConnect', icon: '🔗', color: '#3B99FC' },
    { id: 'coinbase', name: 'Coinbase Wallet', icon: '🔵', color: '#0052FF' },
  ]}
  onConnect={handleConnect}
/>
```

### Custom Theme

```tsx
<WalletConnectButton
  onConnect={handleConnect}
  theme={{
    primary: '#ec4899',
    secondary: '#f472b6',
    accent: '#db2777',
  }}
  size="lg"
/>
```

### Size Variants

```tsx
<WalletConnectButton size="sm" />
<WalletConnectButton size="md" />
<WalletConnectButton size="lg" />
```

### With Connected State

```tsx
<WalletConnectButton
  onConnect={handleConnect}
  onDisconnect={handleDisconnect}
  walletData={{
    address: '0x1234...5678',
    chainId: 1,
    balance: '1.234 ETH',
    provider: myWalletProvider,
  }}
  showFullAddress={false}
/>
```

### Web3 Integration Example (wagmi)

```tsx
import { useConnect, useDisconnect, useAccount } from 'wagmi';

function MyComponent() {
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { address, isConnected, chain } = useAccount();

  const providers = connectors.map(connector => ({
    id: connector.id,
    name: connector.name,
    icon: '🦊', // Use appropriate icon
    color: '#6366f1',
  }));

  const handleConnect = async (provider) => {
    const connector = connectors.find(c => c.id === provider.id);
    if (connector) {
      await connect({ connector });
    }
  };

  return (
    <WalletConnectButton
      providers={providers}
      onConnect={handleConnect}
      onDisconnect={() => disconnect()}
      walletData={isConnected ? {
        address: address || '',
        chainId: chain?.id,
        provider: providers[0],
      } : undefined}
    />
  );
}
```

### Web3 Integration Example (ethers.js)

```tsx
import { ethers } from 'ethers';

async function handleConnect(provider) {
  try {
    // Request account access
    const provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send('eth_requestAccounts', []);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    const balance = await provider.getBalance(address);
    
    return {
      address,
      chainId: (await provider.getNetwork()).chainId,
      balance: ethers.formatEther(balance),
      provider,
    };
  } catch (error) {
    console.error('Connection failed:', error);
    throw error;
  }
}
```

## Customization

### Colors

You can customize the theme by providing color values:

```tsx
<WalletConnectButton
  theme={{
    primary: '#6366f1',    // Primary glow color
    secondary: '#8b5cf6',  // Secondary glow color
    accent: '#ec4899',     // Accent glow color
  }}
/>
```

### Sizes

Three size variants are available:

- `sm` - Compact (px-3 py-1.5, text-sm)
- `md` - Medium (px-5 py-2.5, text-base) - **default**
- `lg` - Large (px-6 py-3, text-lg)

### Glass Effect Intensity

Modify `glassmorphism.css` to adjust the glass effect:

```css
.liquid-glass {
  /* Adjust these values for different effects */
  background: rgba(255, 255, 255, 0.1);  /* Opacity */
  backdrop-filter: blur(20px);             /* Blur amount */
  border: 1px solid rgba(255, 255, 255, 0.2); /* Border opacity */
}
```

## Accessibility

The component includes full accessibility support:

- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ ARIA labels and roles
- ✅ Focus indicators
- ✅ Reduced motion support for users who prefer it

## Performance

- Uses Framer Motion for hardware-accelerated animations
- Optimized re-renders with React hooks
- CSS transforms for smooth animations
- Reduced motion support for accessibility

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
