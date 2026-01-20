# WalletConnect Button - Quick Reference

## Installation

```bash
npm install react framer-motion
```

## Basic Usage

```tsx
import WalletConnectButton from './components/WalletConnectButton';

function App() {
  const handleConnect = async (provider) => {
    // Your Web3 connection logic here
  };

  return (
    <WalletConnectButton
      onConnect={handleConnect}
      size="lg"
    />
  );
}
```

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onConnect` | `(provider) => Promise<void>` | - | Connection callback |
| `onDisconnect` | `() => Promise<void>` | - | Disconnect callback |
| `providers` | `WalletProvider[]` | MetaMask, WalletConnect, Coinbase | Wallet options |
| `theme` | `{primary, secondary, accent}` | - | Custom colors |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size |
| `showFullAddress` | `boolean` | `false` | Show full address |
| `disabled` | `boolean` | `false` | Disable button |

## TypeScript Types

```typescript
// Connection states
type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

// Wallet provider
interface WalletProvider {
  id: string;      // Unique ID
  name: string;    // Display name
  icon: string;    // Emoji or SVG
  color: string;   // Brand color
}

// Wallet data
interface WalletData {
  address: string;
  chainId?: number;
  balance?: string;
  provider: WalletProvider;
}
```

## Common Patterns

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

### Custom Theme

```tsx
<WalletConnectButton
  onConnect={handleConnect}
  theme={{
    primary: '#ec4899',
    secondary: '#f472b6',
    accent: '#db2777',
  }}
/>
```

### With wagmi

```tsx
import { useConnect, useDisconnect, useAccount } from 'wagmi';

const { connect, connectors } = useConnect();
const { disconnect } = useDisconnect();
const { address, isConnected } = useAccount();

const providers = connectors.map(c => ({
  id: c.id,
  name: c.name,
  icon: '🦊',
  color: '#6366f1',
}));

<WalletConnectButton
  providers={providers}
  onConnect={async (p) => connect({ connector: connectors.find(c => c.id === p.id)! })}
  onDisconnect={() => disconnect()}
  walletData={isConnected ? { address, provider: providers[0] } : undefined}
/>
```

### With ethers.js

```tsx
import { ethers } from 'ethers';

const handleConnect = async () => {
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  return { address };
};
```

## Size Comparison

- **sm** - Compact, good for navigation bars
- **md** - Standard, good for inline usage
- **lg** - Large, good for hero sections

## Animation Classes

The component automatically applies these animation classes:
- `.liquid-glass` - Glass morphism effect
- `.glowing-edge` - Neon glow on hover
- `.inner-reflection` - Shimmer sweep
- `.hover-scale` - Scale on hover
- `.press-effect` - Press down on click

## Custom CSS

Override styles in `glassmorphism.css`:

```css
.liquid-glass {
  /* Adjust blur */
  backdrop-filter: blur(30px);
  
  /* Adjust opacity */
  background: rgba(255, 255, 255, 0.15);
  
  /* Adjust border */
  border: 2px solid rgba(255, 255, 255, 0.3);
}
```

## Accessibility

The component includes:
- ✅ ARIA labels
- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Focus indicators
- ✅ Screen reader support

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers

## Troubleshooting

### Button not showing
- Check that Tailwind CSS is imported
- Verify `index.css` is imported in main.tsx

### Animations not smooth
- Ensure Framer Motion is installed
- Check browser hardware acceleration

### TypeScript errors
- Import types: `import type { WalletProvider, WalletData }`
- Use the provided interfaces

## Files

- `src/components/WalletConnectButton.tsx` - Main component
- `src/styles/glassmorphism.css` - CSS effects
- `src/App.tsx` - Demo and examples
- `src/examples/Web3IntegrationExamples.tsx` - Web3 integrations

## Support

See full documentation in:
- [README-WalletConnect-Button.md](./README-WalletConnect-Button.md)
- [IMPLEMENTATION.md](./IMPLEMENTATION.md)
