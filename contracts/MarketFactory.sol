// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./PredictionMarket.sol";
import "./AMMPool.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MarketFactory is Ownable {
    address[] public allMarkets;
    address[] public allPools;
    
    event MarketCreated(address indexed marketAddress, address indexed poolAddress, string question, address creator);

    constructor() Ownable(msg.sender) {}

    function createMarket(
        string memory question,
        string[] memory outcomeNames,
        address collateralToken,
        uint256 expirationTime,
        uint256 initialLiquidity
    ) external returns (address, address) {
        require(outcomeNames.length == 2, "Only binary markets supported");
        
        PredictionMarket newMarket = new PredictionMarket(
            question,
            outcomeNames,
            collateralToken,
            expirationTime,
            msg.sender
        );
        
        address[] memory shares = newMarket.getShareTokens();
        
        AMMPool newPool = new AMMPool(
            address(newMarket),
            collateralToken,
            shares
        );
        
        // Transfer initial liquidity from creator to factory, then to pool
        IERC20(collateralToken).transferFrom(msg.sender, address(this), initialLiquidity);
        IERC20(collateralToken).approve(address(newPool), initialLiquidity);
        newPool.initialize(initialLiquidity);
        
        // Transfer ownership of pool to creator
        newPool.transferOwnership(msg.sender);
        
        allMarkets.push(address(newMarket));
        allPools.push(address(newPool));
        
        emit MarketCreated(address(newMarket), address(newPool), question, msg.sender);
        return (address(newMarket), address(newPool));
    }

    function getMarketsCount() external view returns (uint256) {
        return allMarkets.length;
    }
}
