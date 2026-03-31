// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IPredictionMarket {
    function question() external view returns (string memory);
    function outcomeNames(uint256 index) external view returns (string memory);
    function shareTokens(uint256 index) external view returns (address);
    function collateralToken() external view returns (address);
    function expirationTime() external view returns (uint256);
    function resolved() external view returns (bool);
    function winningOutcomeIndex() external view returns (uint256);
    function paused() external view returns (bool);
    
    function mintShares(address to, uint256 amount) external;
    function burnShares(address from, uint256 amount) external;
    function resolve(uint256 _winningOutcomeIndex) external;
    function redeemWinningShares(uint256 amount) external;
    function getShareTokens() external view returns (address[] memory);
}
