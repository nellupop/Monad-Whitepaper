// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IPredictionMarket.sol";
import "./ShareToken.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract AMMPool is ReentrancyGuard, Ownable {
    IPredictionMarket public market;
    IERC20 public collateralToken;
    address[] public shareTokens;
    
    uint256[] public reserves;
    uint256 public constant FEE_BPS = 50; // 0.5%
    uint256 public constant BPS_DENOMINATOR = 10000;

    event SharesBought(address indexed buyer, uint256 outcomeIndex, uint256 collateralAmount, uint256 sharesBought);
    event SharesSold(address indexed seller, uint256 outcomeIndex, uint256 shareAmount, uint256 collateralReceived);

    constructor(address _market, address _collateralToken, address[] memory _shareTokens) Ownable(msg.sender) {
        market = IPredictionMarket(_market);
        collateralToken = IERC20(_collateralToken);
        shareTokens = _shareTokens;
        for (uint256 i = 0; i < _shareTokens.length; i++) {
            reserves.push(0);
        }
    }

    function initialize(uint256 collateralAmount) external onlyOwner {
        require(reserves[0] == 0 && reserves[1] == 0, "Already initialized");
        
        collateralToken.transferFrom(msg.sender, address(this), collateralAmount);
        collateralToken.approve(address(market), collateralAmount);
        market.mintShares(address(this), collateralAmount);
        
        for (uint256 i = 0; i < shareTokens.length; i++) {
            reserves[i] = collateralAmount;
        }
    }

    function buy(uint256 outcomeIndex, uint256 collateralAmount) external nonReentrant {
        require(outcomeIndex < shareTokens.length, "Invalid outcomeIndex");
        
        uint256 fee = (collateralAmount * FEE_BPS) / BPS_DENOMINATOR;
        uint256 collateralAfterFee = collateralAmount - fee;
        
        collateralToken.transferFrom(msg.sender, address(this), collateralAmount);
        collateralToken.transfer(owner(), fee);
        
        uint256 sharesToGive = calculateBuyAmount(outcomeIndex, collateralAfterFee);
        
        collateralToken.approve(address(market), collateralAfterFee);
        market.mintShares(address(this), collateralAfterFee);
        
        // Update reserves
        for (uint256 i = 0; i < shareTokens.length; i++) {
            reserves[i] += collateralAfterFee;
        }
        reserves[outcomeIndex] -= sharesToGive;
        
        IERC20(shareTokens[outcomeIndex]).transfer(msg.sender, sharesToGive);
        
        emit SharesBought(msg.sender, outcomeIndex, collateralAmount, sharesToGive);
    }

    function sell(uint256 outcomeIndex, uint256 shareAmount) external nonReentrant {
        require(outcomeIndex < shareTokens.length, "Invalid outcomeIndex");
        
        uint256 collateralToReturn = calculateSellAmount(outcomeIndex, shareAmount);
        
        uint256 fee = (collateralToReturn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 collateralAfterFee = collateralToReturn - fee;

        IERC20(shareTokens[outcomeIndex]).transferFrom(msg.sender, address(this), shareAmount);
        
        // Update reserves
        reserves[outcomeIndex] += shareAmount;
        uint256 otherIndex = outcomeIndex == 0 ? 1 : 0;
        
        require(reserves[outcomeIndex] >= collateralToReturn, "Insufficient reserve T");
        require(reserves[otherIndex] >= collateralToReturn, "Insufficient reserve O");
        
        reserves[outcomeIndex] -= collateralToReturn;
        reserves[otherIndex] -= collateralToReturn;
        
        // Collateral is released by burning shares
        market.burnShares(address(this), collateralToReturn);
        
        collateralToken.transfer(msg.sender, collateralAfterFee);
        collateralToken.transfer(owner(), fee);
        
        emit SharesSold(msg.sender, outcomeIndex, shareAmount, collateralAfterFee);
    }

    function calculateBuyAmount(uint256 outcomeIndex, uint256 collateralAmount) public view returns (uint256) {
        uint256 otherIndex = outcomeIndex == 0 ? 1 : 0;
        uint256 k = reserves[0] * reserves[1];
        uint256 newOtherReserve = reserves[otherIndex] + collateralAmount;
        uint256 newTargetReserve = k / newOtherReserve;
        
        return reserves[outcomeIndex] + collateralAmount - newTargetReserve;
    }

    function calculateSellAmount(uint256 outcomeIndex, uint256 shareAmount) public view returns (uint256) {
        uint256 otherIndex = outcomeIndex == 0 ? 1 : 0;
        uint256 r_t = reserves[outcomeIndex];
        uint256 r_o = reserves[otherIndex];
        uint256 S = shareAmount;
        
        uint256 b = r_t + r_o + S;
        uint256 c_val = S * r_o;
        
        uint256 discriminant = b * b - 4 * c_val;
        uint256 root = sqrt(discriminant);
        
        return (b - root) / 2;
    }

    function sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }
}
