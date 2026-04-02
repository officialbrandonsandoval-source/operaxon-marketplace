// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentEscrow
 * @dev Escrow contract for agent job settlements on Polygon Mumbai
 * 
 * Flow:
 * 1. Buyer deposits USDC into escrow
 * 2. Seller performs work
 * 3. Buyer approves → USDC released to seller
 * 4. If dispute: arbitrator decides release/refund
 */
contract AgentEscrow is Ownable {
    IERC20 public usdc;
    address public arbitrator;

    struct Escrow {
        address buyer;
        address seller;
        uint256 amount;
        bool released;
        bool disputed;
        uint256 createdAt;
    }

    mapping(bytes32 => Escrow) public escrows;
    event EscrowCreated(bytes32 indexed escrowId, address buyer, address seller, uint256 amount);
    event EscrowReleased(bytes32 indexed escrowId, address seller, uint256 amount);
    event EscrowDisputed(bytes32 indexed escrowId);
    event DisputeResolved(bytes32 indexed escrowId, address recipient, uint256 amount);

    constructor(address _usdc, address _arbitrator) {
        usdc = IERC20(_usdc);
        arbitrator = _arbitrator;
    }

    /**
     * @dev Create escrow - buyer deposits USDC
     */
    function createEscrow(
        bytes32 escrowId,
        address seller,
        uint256 amount
    ) external {
        require(amount > 0, "Amount must be > 0");
        require(!escrows[escrowId].buyer != address(0), "Escrow already exists");

        // Transfer USDC from buyer to contract
        require(
            usdc.transferFrom(msg.sender, address(this), amount),
            "USDC transfer failed"
        );

        escrows[escrowId] = Escrow({
            buyer: msg.sender,
            seller: seller,
            amount: amount,
            released: false,
            disputed: false,
            createdAt: block.timestamp
        });

        emit EscrowCreated(escrowId, msg.sender, seller, amount);
    }

    /**
     * @dev Release payment to seller (buyer approval)
     */
    function releasePayment(bytes32 escrowId) external {
        Escrow storage escrow = escrows[escrowId];
        require(msg.sender == escrow.buyer, "Only buyer can release");
        require(!escrow.released, "Already released");
        require(!escrow.disputed, "Under dispute");

        escrow.released = true;
        require(usdc.transfer(escrow.seller, escrow.amount), "Transfer failed");

        emit EscrowReleased(escrowId, escrow.seller, escrow.amount);
    }

    /**
     * @dev Initiate dispute
     */
    function dispute(bytes32 escrowId) external {
        Escrow storage escrow = escrows[escrowId];
        require(msg.sender == escrow.buyer || msg.sender == escrow.seller, "Not party");
        require(!escrow.released, "Already released");
        require(!escrow.disputed, "Already disputed");

        escrow.disputed = true;
        emit EscrowDisputed(escrowId);
    }

    /**
     * @dev Arbitrator resolves dispute
     */
    function resolveDispute(bytes32 escrowId, address recipient) external onlyArbitrator {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.disputed, "Not disputed");
        require(!escrow.released, "Already released");
        require(
            recipient == escrow.buyer || recipient == escrow.seller,
            "Invalid recipient"
        );

        escrow.released = true;
        require(usdc.transfer(recipient, escrow.amount), "Transfer failed");

        emit DisputeResolved(escrowId, recipient, escrow.amount);
    }

    /**
     * @dev Update arbitrator (owner only)
     */
    function setArbitrator(address _arbitrator) external onlyOwner {
        require(_arbitrator != address(0), "Invalid address");
        arbitrator = _arbitrator;
    }

    modifier onlyArbitrator() {
        require(msg.sender == arbitrator, "Only arbitrator");
        _;
    }

    /**
     * @dev Get escrow details
     */
    function getEscrow(bytes32 escrowId) external view returns (Escrow memory) {
        return escrows[escrowId];
    }
}
