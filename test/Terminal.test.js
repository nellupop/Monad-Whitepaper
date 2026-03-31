const { expect } = require("chai");
const { ethers, network } = require("hardhat");

describe("Terminal Prediction Market", function () {
  let factory, settlement, mockUSDC, market, pool;
  let owner, creator, user1, user2;
  const initialLiquidity = ethers.parseEther("1000");
  const expirationTime = Math.floor(Date.now() / 1000) + 3600;

  before(async function () {
    [owner, creator, user1, user2] = await ethers.getSigners();

    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();

    const Settlement = await ethers.getContractFactory("Settlement");
    settlement = await Settlement.deploy();

    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    factory = await MarketFactory.deploy();
  });

  it("Should create a new market", async function () {
    await mockUSDC.mint(creator.address, initialLiquidity);
    await mockUSDC.connect(creator).approve(await factory.getAddress(), initialLiquidity);

    const tx = await factory.connect(creator).createMarket(
      "Will ETH hit $10k in 2025?",
      ["YES", "NO"],
      await mockUSDC.getAddress(),
      expirationTime,
      initialLiquidity
    );

    const receipt = await tx.wait();
    const event = receipt.logs.find(log => {
        try {
            const parsed = factory.interface.parseLog(log);
            return parsed && parsed.name === 'MarketCreated';
        } catch (e) {
            return false;
        }
    });
    const parsedLog = factory.interface.parseLog(event);
    market = await ethers.getContractAt("PredictionMarket", parsedLog.args.marketAddress);
    pool = await ethers.getContractAt("AMMPool", parsedLog.args.poolAddress);

    expect(await market.question()).to.equal("Will ETH hit $10k in 2025?");
  });

  it("Should allow buying YES shares", async function () {
    const buyAmount = ethers.parseEther("100");
    await mockUSDC.mint(user1.address, buyAmount);
    await mockUSDC.connect(user1).approve(await pool.getAddress(), buyAmount);

    const expectedShares = await pool.calculateBuyAmount(0, ethers.parseEther("99.5")); // 100 - 0.5% fee
    
    await expect(pool.connect(user1).buy(0, buyAmount))
      .to.emit(pool, "SharesBought")
      .withArgs(user1.address, 0, buyAmount, expectedShares);

    const yesTokenAddress = await market.shareTokens(0);
    const yesToken = await ethers.getContractAt("ShareToken", yesTokenAddress);
    expect(await yesToken.balanceOf(user1.address)).to.equal(expectedShares);
  });

  it("Should allow selling YES shares", async function () {
    const yesTokenAddress = await market.shareTokens(0);
    const yesToken = await ethers.getContractAt("ShareToken", yesTokenAddress);
    const user1Balance = await yesToken.balanceOf(user1.address);
    
    await yesToken.connect(user1).approve(await pool.getAddress(), user1Balance);
    
    const expectedCollateral = await pool.calculateSellAmount(0, user1Balance);
    const fee = (expectedCollateral * 50n) / 10000n;
    const expectedAfterFee = expectedCollateral - fee;

    await expect(pool.connect(user1).sell(0, user1Balance))
      .to.emit(pool, "SharesSold");
      
    const user1USDC = await mockUSDC.balanceOf(user1.address);
    expect(user1USDC).to.be.closeTo(expectedAfterFee, ethers.parseUnits("1", 12));
  });

  it("Should resolve market and allow redemption", async function () {
    // Check initial balance
    const initialUSDC = await mockUSDC.balanceOf(user1.address);
    
    // Buy some shares again
    const buyAmount = ethers.parseEther("100");
    await mockUSDC.mint(user1.address, buyAmount);
    await mockUSDC.connect(user1).approve(await pool.getAddress(), buyAmount);
    await pool.connect(user1).buy(0, buyAmount);

    const yesTokenAddress = await market.shareTokens(0);
    const yesToken = await ethers.getContractAt("ShareToken", yesTokenAddress);
    const user1Balance = await yesToken.balanceOf(user1.address);

    // Fast forward time
    await network.provider.send("evm_increaseTime", [3600]);
    await network.provider.send("evm_mine");

    await market.connect(creator).resolve(0); // YES wins

    await yesToken.connect(user1).approve(await settlement.getAddress(), user1Balance);
    await settlement.connect(user1).redeem(await market.getAddress(), user1Balance);

    expect(await yesToken.balanceOf(user1.address)).to.equal(0);
    
    const finalUSDC = await mockUSDC.balanceOf(user1.address);
    // User should have gained exactly user1Balance USDC (ignoring the 100 they spent to buy)
    // Wait, let's just check if final balance is initial + 100 (minted) - 100 (spent) + user1Balance
    expect(finalUSDC).to.equal(initialUSDC + user1Balance);
  });
});
