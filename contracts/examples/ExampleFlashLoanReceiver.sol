// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../interfaces/IFlashLoanReceiver.sol";
import "../interfaces/IERC20.sol";

/**
 * @title ExampleFlashLoanReceiver
 * @notice Example implementation of a flash loan receiver contract
 * @dev This is a simple example demonstrating how to implement IFlashLoanReceiver
 * In production, you would add your custom logic (arbitrage, liquidation, etc.)
 */
contract ExampleFlashLoanReceiver is IFlashLoanReceiver {
    address public flashLoanContract;
    address public owner;
    
    event OperationExecuted(
        address indexed token,
        uint256 amount,
        uint256 fee,
        address indexed initiator
    );
    
    error Unauthorized();
    error InsufficientBalance();
    
    modifier onlyFlashLoan() {
        if (msg.sender != flashLoanContract) {
            revert Unauthorized();
        }
        _;
    }
    
    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert Unauthorized();
        }
        _;
    }
    
    constructor(address _flashLoanContract) {
        flashLoanContract = _flashLoanContract;
        owner = msg.sender;
    }
    
    /**
     * @notice Callback function called by the flash loan contract
     * @param token The address of the flash-borrowed token
     * @param amount The amount of tokens flash-borrowed
     * @param fee The fee to be paid on top of the borrowed amount
     * @param initiator The address that initiated the flash loan
     * @param params Arbitrary data passed for custom logic
     * @return True if the execution succeeds
     */
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external override onlyFlashLoan returns (bool) {
        uint256 amountToRepay = amount + fee;
        
        // ========================================
        // YOUR CUSTOM LOGIC GOES HERE
        // ========================================
        // Examples:
        // 1. Execute arbitrage across DEXs
        // 2. Liquidate undercollateralized positions
        // 3. Perform collateral swaps
        // 4. Refinance debt positions
        
        // For this example, we simply verify we have the funds to repay
        // In a real scenario, you would use the borrowed funds to generate profit
        
        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance < amountToRepay) {
            revert InsufficientBalance();
        }
        
        // Approve the flash loan contract to take back the borrowed amount + fee
        IERC20(token).approve(flashLoanContract, amountToRepay);
        
        emit OperationExecuted(token, amount, fee, initiator);
        
        return true;
    }
    
    /**
     * @notice Initiates a flash loan
     * @param token The token to borrow
     * @param amount The amount to borrow
     * @param params Custom parameters for the operation
     */
    function requestFlashLoan(
        address token,
        uint256 amount,
        bytes calldata params
    ) external onlyOwner {
        // Call the flash loan contract
        (bool success, ) = flashLoanContract.call(
            abi.encodeWithSignature(
                "flashLoan(address,address,uint256,bytes)",
                address(this),
                token,
                amount,
                params
            )
        );
        require(success, "Flash loan failed");
    }
    
    /**
     * @notice Allows owner to withdraw tokens from this contract
     * @param token The token to withdraw
     * @param amount The amount to withdraw
     */
    function withdrawToken(address token, uint256 amount) external onlyOwner {
        require(
            IERC20(token).transfer(owner, amount),
            "Transfer failed"
        );
    }
    
    /**
     * @notice Allows the contract to receive tokens
     */
    receive() external payable {}
}
