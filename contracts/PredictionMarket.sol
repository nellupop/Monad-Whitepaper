// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./ShareToken.sol";
import "./IPredictionMarket.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PredictionMarket is IPredictionMarket, ReentrancyGuard, Ownable {
    string public question;
    string[] private _outcomeNames;
    ShareToken[] private _shareTokens;
    IERC20 private _collateralToken;
    uint256 public expirationTime;
    
    bool public resolved;
    uint256 public winningOutcomeIndex;
    bool public paused;

    event MarketResolved(uint256 winningOutcomeIndex);
    event MarketPaused(bool paused);
    event SharesMinted(address indexed to, uint256 amount);
    event SharesBurned(address indexed from, uint256 amount);
    event SharesRedeemed(address indexed from, uint256 amount);

    modifier whenNotPaused() {
        require(!paused, "Paused");
        _;
    }

    constructor(
        string memory _question,
        string[] memory outcomeNames_,
        address collateralToken_,
        uint256 _expirationTime,
        address _owner
    ) Ownable(_owner) {
        question = _question;
        _outcomeNames = outcomeNames_;
        _collateralToken = IERC20(collateralToken_);
        expirationTime = _expirationTime;
        
        for (uint256 i = 0; i < outcomeNames_.length; i++) {
            _shareTokens.push(new ShareToken(
                string(abi.encodePacked("Terminal ", outcomeNames_[i], " Share")),
                string(abi.encodePacked("T-", outcomeNames_[i])),
                address(this)
            ));
        }
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit MarketPaused(_paused);
    }

    function mintShares(address to, uint256 amount) external whenNotPaused nonReentrant {
        require(!resolved, "Resolved");
        require(block.timestamp < expirationTime, "Expired");
        
        _collateralToken.transferFrom(msg.sender, address(this), amount);
        for (uint256 i = 0; i < _shareTokens.length; i++) {
            _shareTokens[i].mint(to, amount);
        }
        emit SharesMinted(to, amount);
    }

    function burnShares(address from, uint256 amount) external whenNotPaused nonReentrant {
        require(!resolved, "Resolved");
        
        for (uint256 i = 0; i < _shareTokens.length; i++) {
            require(from == msg.sender, "Unauthorized burn");
            _shareTokens[i].burn(from, amount);
        }
        _collateralToken.transfer(from, amount);
        emit SharesBurned(from, amount);
    }

    function resolve(uint256 _winningOutcomeIndex) external onlyOwner {
        require(!resolved, "Already resolved");
        require(block.timestamp >= expirationTime, "Not expired yet");
        require(_winningOutcomeIndex < _shareTokens.length, "Invalid index");
        
        resolved = true;
        winningOutcomeIndex = _winningOutcomeIndex;
        emit MarketResolved(_winningOutcomeIndex);
    }

    function redeemWinningShares(uint256 amount) external whenNotPaused nonReentrant {
        require(resolved, "Not resolved");
        
        _shareTokens[winningOutcomeIndex].burn(msg.sender, amount);
        _collateralToken.transfer(msg.sender, amount);
        emit SharesRedeemed(msg.sender, amount);
    }

    function getShareTokens() external view returns (address[] memory) {
        address[] memory tokens = new address[](_shareTokens.length);
        for (uint256 i = 0; i < _shareTokens.length; i++) {
            tokens[i] = address(_shareTokens[i]);
        }
        return tokens;
    }

    function outcomeNames(uint256 index) external view returns (string memory) {
        return _outcomeNames[index];
    }
    
    function shareTokens(uint256 index) external view returns (address) {
        return address(_shareTokens[index]);
    }

    function collateralToken() external view returns (address) {
        return address(_collateralToken);
    }
}
