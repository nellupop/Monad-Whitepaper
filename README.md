# Terminal Prediction Market Contracts

Terminal is a decentralized binary prediction market platform on Sepolia/Arc.

## Architecture

- **MarketFactory.sol**: Factory contract to deploy new prediction markets and their associated AMM pools.
- **PredictionMarket.sol**: Individual market contract storing state, question, outcomes, and managing share tokens.
- **ShareToken.sol**: ERC-20 token representing a share in a specific outcome (YES/NO).
- **AMMPool.sol**: Automated Market Maker using a constant product formula ($x * y = k$) for price discovery.
- **Settlement.sol**: Contract for resolving markets and allowing users to redeem winning shares for collateral.
- **IPredictionMarket.sol**: Interface for market interactions.

## Key Features

- **Constant Product AMM**: Ensures liquidity and price discovery based on supply and demand.
- **Collateral-Backed Shares**: Every share is backed 1:1 by collateral (e.g., USDC).
- **Fee Mechanism**: 0.5% fee on trades, directed to the market creator/platform.
- **Slippage Protection**: Prices are calculated based on pool reserves.

## Getting Started

### Prerequisites

- Node.js & npm
- Hardhat

### Installation

```bash
npm install
```

### Testing

```bash
npx hardhat test
```

### Deployment (Sepolia)

1. Set up your environment variables:
   - `SEPOLIA_URL`: Your Sepolia RPC URL.
   - `PRIVATE_KEY`: Your deployment private key.

2. Run the deployment script:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

## Usage

1. **Create a Market**: Call `MarketFactory.createMarket` with the question, outcomes, collateral address, and initial liquidity.
2. **Buy Shares**: Call `AMMPool.buy` with the desired outcome index and collateral amount.
3. **Sell Shares**: Call `AMMPool.sell` with the share amount.
4. **Resolve Market**: After expiration, the creator calls `PredictionMarket.resolve`.
5. **Redeem Winnings**: Call `Settlement.redeem` to collect collateral for winning shares.
