import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import { env } from '../config.js';

const AUCTION_ABI = [
  'function placeBid(uint256 auctionId, uint256 amount) payable',
  'function createAuction(string title,string description,string category,uint256 startPrice,uint256 reservePrice,uint256 endTime,bool extensionsEnabled) returns (uint256)',
  'function settleAuction(uint256 auctionId)',
  'function withdrawFunds()',
  'event BidPlaced(uint256 indexed auctionId,address indexed bidder,uint256 amount)',
  'event AuctionCreated(uint256 indexed auctionId,address indexed seller)',
  'event AuctionSettled(uint256 indexed auctionId,address indexed winner,uint256 amount)'
];

export type CreateAuctionArgs = {
  title: string;
  description: string;
  category: string;
  startPriceWei: bigint;
  reservePriceWei: bigint;
  endTimeUnix: bigint;
  extensionsEnabled: boolean;
};

export type PlaceBidArgs = {
  onChainAuctionId: bigint;
  amountWei: bigint;
};

export type ContractService = {
  createAuction: (args: CreateAuctionArgs) => Promise<{ txHash?: string; onChainAuctionId?: bigint }>;
  placeBid: (args: PlaceBidArgs) => Promise<{ txHash?: string }>;
  settleAuction: (onChainAuctionId: bigint) => Promise<{ txHash?: string }>;
  withdrawFunds: () => Promise<{ txHash?: string }>;
};

export function createContractService(): ContractService {
  const provider = new JsonRpcProvider(env.ARC_RPC_URL, env.ARC_CHAIN_ID);

  const relayerKey = env.RELAYER_PRIVATE_KEY?.trim();
  const signer = relayerKey ? new Wallet(relayerKey, provider) : null;

  const contract = new Contract(env.AUCTION_CONTRACT_ADDRESS, AUCTION_ABI, signer ?? provider);

  return {
    async createAuction(args) {
      if (!signer) return {};
      const tx = await contract.createAuction(
        args.title,
        args.description,
        args.category,
        args.startPriceWei,
        args.reservePriceWei,
        args.endTimeUnix,
        args.extensionsEnabled
      );
      const receipt = await tx.wait();
      const created = receipt?.logs
        ?.map((l: any) => {
          try {
            return contract.interface.parseLog(l);
          } catch {
            return null;
          }
        })
        .find((p: any) => p?.name === 'AuctionCreated');

      const onChainAuctionId = created?.args?.auctionId as bigint | undefined;
      return { txHash: receipt?.hash ?? tx.hash, onChainAuctionId };
    },

    async placeBid(args) {
      if (!signer) return {};
      const tx = await contract.placeBid(args.onChainAuctionId, args.amountWei, { value: args.amountWei });
      const receipt = await tx.wait();
      return { txHash: receipt?.hash ?? tx.hash };
    },

    async settleAuction(onChainAuctionId) {
      if (!signer) return {};
      const tx = await contract.settleAuction(onChainAuctionId);
      const receipt = await tx.wait();
      return { txHash: receipt?.hash ?? tx.hash };
    },

    async withdrawFunds() {
      if (!signer) return {};
      const tx = await contract.withdrawFunds();
      const receipt = await tx.wait();
      return { txHash: receipt?.hash ?? tx.hash };
    }
  };
}
