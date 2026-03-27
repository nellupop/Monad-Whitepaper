// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IFlashLoanReceiver
 * @notice Interface that flash loan borrowers must implement
 * @dev The receiver contract must implement this interface to execute custom logic
 * during the flash loan and ensure repayment within the same transaction
 */
interface IFlashLoanReceiver {
    /**
     * @notice Executes an operation after receiving the flash-borrowed assets
     * @param token The address of the flash-borrowed token
     * @param amount The amount of tokens flash-borrowed
     * @param fee The fee to be paid on top of the borrowed amount
     * @param initiator The address that initiated the flash loan
     * @param params Arbitrary data passed from the initiator for custom logic
     * @return True if the execution of the operation succeeds, false otherwise
     */
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external returns (bool);
}
