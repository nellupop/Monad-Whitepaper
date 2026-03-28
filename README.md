# Monad-Whitepaper

A Whitepaper on the Monad L1 Blockchain

## WalletConnect Button Component

This repository also includes a highly aesthetic, sophisticated WalletConnect button component for React + TypeScript with advanced visual effects.

### Features

- ✨ **Liquid Glass Morphism** - Frosted glass effect with backdrop blur
- 🌟 **Glowing Edges** - Neon glow with pulse animations
- 🎨 **Smooth Hover Effects** - Scale transitions and color shifts
- 🔄 **Connect Animation** - Ripple effects on click
- 💼 **Multi-wallet Support** - MetaMask, WalletConnect, Coinbase, Phantom, Trust Wallet
- 📱 **Responsive Design** - Mobile and desktop
- ♿ **Accessible** - ARIA labels and keyboard navigation
- 🎯 **TypeScript** - Fully typed with comprehensive interfaces

### Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### Usage

```tsx
import WalletConnectButton from './src/components/WalletConnectButton';

<WalletConnectButton
  onConnect={handleConnect}
  onDisconnect={handleDisconnect}
  size="lg"
/>
```

### Documentation

- [WalletConnect Button Documentation](./README-WalletConnect-Button.md)
- [Implementation Details](./IMPLEMENTATION.md)

### Component Files

- `src/components/WalletConnectButton.tsx` - Main component
- `src/styles/glassmorphism.css` - Advanced CSS effects
- `src/App.tsx` - Demo application
- `src/examples/Web3IntegrationExamples.tsx` - Web3 integration examples
