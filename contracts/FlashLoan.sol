// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IERC20.sol";
import "./interfaces/IFlashLoanReceiver.sol";

/**
 * @title FlashLoan
 * @notice Implements a flash loan mechanism allowing uncollateralized borrowing
 * that must be repaid within the same transaction
 * @dev Includes reentrancy protection, fee calculation (0.09%), and proper validation
 */
contract FlashLoan {
    uint256 private constant FEE_RATE = 9; // 0.09% = 9/10000
    uint256 private constant FEE_PRECISION = 10000;
    uint256 private constant REENTRANCY_NOT_ENTERED = 1;
    uint256 private constant REENTRANCY_ENTERED = 2;

    address public owner;
    uint256 private reentrancyStatus;
    
    mapping(address => uint256) public totalFeesCollected;

    event FlashLoanExecuted(
        address indexed receiver,
        address indexed token,
        uint256 amount,
        uint256 fee,
        address indexed initiator
    );
    
    event FeeCollected(
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );
    
    event FlashLoanFailed(
        address indexed receiver,
        address indexed token,
        uint256 amount,
        string reason
    );
    
    event OwnershipTransferred(
        address indexed previousOwner,
        address indexed newOwner
    );

    error InsufficientContractBalance();
    error InvalidAmount();
    error InvalidReceiver();
    error InvalidToken();
    error FlashLoanNotRepaid();
    error ReentrancyDetected();
    error Unauthorized();
    error TransferFailed();
    error ExecutionFailed();

    modifier nonReentrant() {
        if (reentrancyStatus == REENTRANCY_ENTERED) {
            revert ReentrancyDetected();
        }
        reentrancyStatus = REENTRANCY_ENTERED;
        _;
        reentrancyStatus = REENTRANCY_NOT_ENTERED;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert Unauthorized();
        }
        _;
    }

    constructor() {
        owner = msg.sender;
        reentrancyStatus = REENTRANCY_NOT_ENTERED;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /**
     * @notice Executes a flash loan
     * @param receiver The contract that will receive and handle the flash loan
     * @param token The ERC20 token to be flash loaned
     * @param amount The amount of tokens to borrow
     * @param params Arbitrary data to pass to the receiver's executeOperation function
     * @dev The receiver must implement IFlashLoanReceiver and return the borrowed amount plus fee
     */
    function flashLoan(
        address receiver,
        address token,
        uint256 amount,
        bytes calldata params
    ) external nonReentrant {
        if (receiver == address(0)) {
            revert InvalidReceiver();
        }
        
        if (token == address(0)) {
            revert InvalidToken();
        }
        
        if (amount == 0) {
            revert InvalidAmount();
        }

        IERC20 tokenContract = IERC20(token);
        uint256 balanceBefore = tokenContract.balanceOf(address(this));
        
        if (balanceBefore < amount) {
            revert InsufficientContractBalance();
        }

        uint256 fee = calculateFee(amount);
        uint256 amountToRepay = amount + fee;

        bool transferSuccess = tokenContract.transfer(receiver, amount);
        if (!transferSuccess) {
            emit FlashLoanFailed(receiver, token, amount, "Transfer to receiver failed");
            revert TransferFailed();
        }

        bool operationSuccess = IFlashLoanReceiver(receiver).executeOperation(
            token,
            amount,
            fee,
            msg.sender,
            params
        );
        
        if (!operationSuccess) {
            emit FlashLoanFailed(receiver, token, amount, "Operation execution failed");
            revert ExecutionFailed();
        }

        uint256 balanceAfter = tokenContract.balanceOf(address(this));
        
        if (balanceAfter < balanceBefore + fee) {
            emit FlashLoanFailed(receiver, token, amount, "Flash loan not repaid");
            revert FlashLoanNotRepaid();
        }

        totalFeesCollected[token] += fee;

        emit FeeCollected(token, fee, block.timestamp);
        emit FlashLoanExecuted(receiver, token, amount, fee, msg.sender);
    }

    /**
     * @notice Calculates the flash loan fee for a given amount
     * @param amount The amount being borrowed
     * @return The fee amount (0.09% of borrowed amount)
     */
    function calculateFee(uint256 amount) public pure returns (uint256) {
        return (amount * FEE_RATE) / FEE_PRECISION;
    }

    /**
     * @notice Returns the available balance for a specific token
     * @param token The token address to check
     * @return The available balance
     */
    function availableBalance(address token) external view returns (uint256) {
        if (token == address(0)) {
            revert InvalidToken();
        }
        return IERC20(token).balanceOf(address(this));
    }

    /**
     * @notice Allows the owner to withdraw collected fees
     * @param token The token address to withdraw
     * @param amount The amount to withdraw
     * @param to The address to receive the withdrawn tokens
     */
    function withdrawFees(
        address token,
        uint256 amount,
        address to
    ) external onlyOwner nonReentrant {
        if (token == address(0)) {
            revert InvalidToken();
        }
        
        if (to == address(0)) {
            revert InvalidReceiver();
        }
        
        if (amount == 0) {
            revert InvalidAmount();
        }

        IERC20 tokenContract = IERC20(token);
        uint256 balance = tokenContract.balanceOf(address(this));
        
        if (balance < amount) {
            revert InsufficientContractBalance();
        }

        bool success = tokenContract.transfer(to, amount);
        if (!success) {
            revert TransferFailed();
        }
    }

    /**
     * @notice Transfers ownership of the contract to a new address
     * @param newOwner The address of the new owner
     */
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) {
            revert InvalidReceiver();
        }
        
        address oldOwner = owner;
        owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }

    /**
     * @notice Returns the current fee rate and precision
     * @return feeRate The fee rate numerator
     * @return precision The fee rate denominator
     */
    function getFeeRate() external pure returns (uint256 feeRate, uint256 precision) {
        return (FEE_RATE, FEE_PRECISION);
    }
}
