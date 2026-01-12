// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IPredictionMarket.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Settlement is ReentrancyGuard {
    event Redeemed(address indexed user, address indexed market, uint256 amount, uint256 collateralReceived);

    function redeem(address marketAddress, uint256 amount) external nonReentrant {
        IPredictionMarket market = IPredictionMarket(marketAddress);
        require(market.resolved(), "Market not resolved");
        
        address winnerToken = market.shareTokens(market.winningOutcomeIndex());
        address collateral = market.collateralToken();
        
        // Transfer winning shares from user to this contract
        IERC20(winnerToken).transferFrom(msg.sender, address(this), amount);
        
        // The market contract will burn from this contract and send collateral to this contract
        market.redeemWinningShares(amount);
        
        // Transfer collateral back to the user
        IERC20(collateral).transfer(msg.sender, amount);
        
        emit Redeemed(msg.sender, marketAddress, amount, amount);
    }
}
