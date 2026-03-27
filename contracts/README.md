# Flash Loan Smart Contract

## Overview

This repository contains a production-ready flash loan smart contract implementation in Solidity. Flash loans allow users to borrow tokens without collateral, with the requirement that the loan must be repaid within the same transaction.

## Features

- **Uncollateralized Borrowing**: Borrow any amount up to the contract's available balance without providing collateral
- **Atomic Transactions**: Loans must be repaid within the same transaction or the entire transaction reverts
- **Fee Collection**: 0.09% fee on all flash loans
- **Reentrancy Protection**: Built-in protection against reentrancy attacks
- **ERC-20 Compatible**: Works with any standard ERC-20 token
- **Event Logging**: Comprehensive event emission for tracking and monitoring
- **Gas Optimized**: Efficient implementation to minimize gas costs
- **Owner Controls**: Administrative functions for fee withdrawal and ownership transfer

## Contract Architecture

### Core Contracts

#### FlashLoan.sol
The main flash loan contract that handles:
- Flash loan execution and validation
- Fee calculation and collection
- Reentrancy protection
- Balance management
- Administrative functions

#### IFlashLoanReceiver.sol
Interface that borrowers must implement to receive flash loans. Contains the `executeOperation` callback function where borrowers implement their custom logic.

#### IERC20.sol
Standard ERC-20 token interface for token interactions.

## How It Works

### Flash Loan Process

1. **Initiate**: User calls `flashLoan()` with receiver address, token, amount, and custom parameters
2. **Validate**: Contract validates inputs and checks available balance
3. **Transfer**: Contract transfers requested tokens to receiver
4. **Execute**: Receiver's `executeOperation()` is called with loan details
5. **Verify**: Contract checks that borrowed amount + fee has been repaid
6. **Complete**: Transaction completes successfully if repaid, otherwise reverts

### Fee Structure

- **Fee Rate**: 0.09% (9 basis points)
- **Calculation**: `fee = (amount * 9) / 10000`
- **Example**: For a 1000 token loan, fee = 0.9 tokens

## Usage

### For Borrowers

To use the flash loan, create a contract that implements `IFlashLoanReceiver`:

```solidity
pragma solidity ^0.8.20;

import "./interfaces/IFlashLoanReceiver.sol";
import "./interfaces/IERC20.sol";

contract MyFlashLoanBorrower is IFlashLoanReceiver {
    address public flashLoanContract;
    
    constructor(address _flashLoanContract) {
        flashLoanContract = _flashLoanContract;
    }
    
    function executeOperation(
        address token,
        uint256 amount,
        uint256 fee,
        address initiator,
        bytes calldata params
    ) external override returns (bool) {
        require(msg.sender == flashLoanContract, "Unauthorized");
        
        // Your custom logic here
        // Example: arbitrage, liquidation, collateral swap, etc.
        
        // Approve repayment of borrowed amount + fee
        uint256 amountToRepay = amount + fee;
        IERC20(token).approve(flashLoanContract, amountToRepay);
        
        return true;
    }
    
    function initiateFlashLoan(
        address token,
        uint256 amount,
        bytes calldata params
    ) external {
        IFlashLoan(flashLoanContract).flashLoan(
            address(this),
            token,
            amount,
            params
        );
    }
}
```

### Key Functions

#### flashLoan()
```solidity
function flashLoan(
    address receiver,    // Contract implementing IFlashLoanReceiver
    address token,       // ERC-20 token to borrow
    uint256 amount,      // Amount to borrow
    bytes calldata params // Custom parameters for executeOperation
) external nonReentrant
```

#### calculateFee()
```solidity
function calculateFee(uint256 amount) public pure returns (uint256)
```
Returns the fee for a given loan amount.

#### availableBalance()
```solidity
function availableBalance(address token) external view returns (uint256)
```
Returns the available balance for flash loans of a specific token.

#### withdrawFees()
```solidity
function withdrawFees(
    address token,
    uint256 amount,
    address to
) external onlyOwner nonReentrant
```
Allows owner to withdraw collected fees.

## Security Features

### Reentrancy Protection
- Custom reentrancy guard using state variable
- Prevents nested flash loan calls
- Protects all state-changing functions

### Input Validation
- Zero address checks
- Zero amount checks
- Balance sufficiency checks
- Return value verification

### Error Handling
- Custom errors for gas efficiency
- Descriptive error messages
- Event emission for failed operations

### Access Control
- Owner-only functions for administrative tasks
- Ownership transfer capability
- No upgrade mechanism (immutable logic)

## Events

```solidity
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
```

## Custom Errors

```solidity
error InsufficientContractBalance();
error InvalidAmount();
error InvalidReceiver();
error InvalidToken();
error FlashLoanNotRepaid();
error ReentrancyDetected();
error Unauthorized();
error TransferFailed();
error ExecutionFailed();
```

## Gas Optimization Techniques

1. **Custom Errors**: Use custom errors instead of require strings (saves ~50 gas per revert)
2. **Constants**: Fee rate and precision stored as constants
3. **Efficient Storage**: Minimal storage slots used
4. **Direct Balance Checks**: Direct ERC-20 balance checks instead of accounting
5. **Single Storage Updates**: Minimize storage writes
6. **View Functions**: Pure/view functions for calculations

## Deployment

1. Deploy the `FlashLoan` contract:
```solidity
FlashLoan flashLoan = new FlashLoan();
```

2. Fund the contract with tokens:
```solidity
IERC20(tokenAddress).transfer(address(flashLoan), initialAmount);
```

3. Contract is ready to serve flash loans

## Testing Recommendations

### Unit Tests
- Test successful flash loan execution
- Test flash loan with repayment failure
- Test fee calculation accuracy
- Test reentrancy protection
- Test access control
- Test edge cases (zero amounts, invalid addresses)

### Integration Tests
- Test with real ERC-20 tokens
- Test with different fee amounts
- Test concurrent flash loan attempts
- Test gas consumption

### Security Tests
- Reentrancy attack attempts
- Flash loan attack simulations
- Front-running scenarios
- Integer overflow/underflow (protected by Solidity 0.8+)

## Use Cases

1. **Arbitrage**: Execute profitable trades across multiple DEXs
2. **Liquidations**: Liquidate undercollateralized positions without capital
3. **Collateral Swaps**: Change collateral type in lending protocols
4. **Debt Refinancing**: Move debt between protocols for better rates
5. **MEV Extraction**: Execute complex MEV strategies

## Limitations

- Requires sufficient token balance in the contract
- Gas costs for complex operations
- Limited to ERC-20 tokens
- Single token per flash loan (no batch loans)

## Best Practices

1. **Always Test**: Thoroughly test your receiver contract before mainnet deployment
2. **Gas Estimation**: Estimate gas costs for your entire operation
3. **Slippage Protection**: Implement slippage checks in your logic
4. **Error Handling**: Handle all possible failure scenarios
5. **Access Control**: Restrict who can call your flash loan receiver

## Version Information

- **Solidity Version**: ^0.8.20
- **License**: MIT
- **Fee Rate**: 0.09%

## Security Considerations

This contract has been designed with security best practices in mind, but it has not been audited. It is recommended to:

1. Conduct a professional security audit before mainnet deployment
2. Start with testnet deployment and testing
3. Gradually increase liquidity limits
4. Monitor all flash loan transactions
5. Have an incident response plan

## Support and Contributions

For questions, issues, or contributions, please refer to the repository's main README.

## License

MIT License - see LICENSE file for details
