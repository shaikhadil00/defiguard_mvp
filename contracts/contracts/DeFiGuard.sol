// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DeFiGuard {
    address public owner;
    mapping(address => bool) public flagged;
    mapping(bytes32 => bool) public evidence;

    event FlagUpdated(address indexed addr, bool flaggedBy);
    event EvidenceAnchored(bytes32 indexed anchorHash, address indexed by);

    // 🔥 New event for transaction monitoring
    event TransactionMonitored(
        address indexed from,
        address indexed to,
        uint256 amount,
        bytes32 txnHash
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "only owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setFlag(address _addr, bool _flag) external onlyOwner {
        flagged[_addr] = _flag;
        emit FlagUpdated(_addr, _flag);
    }

    function anchor(bytes32 _evidenceHash) external onlyOwner {
        evidence[_evidenceHash] = true;
        emit EvidenceAnchored(_evidenceHash, msg.sender);
    }

    // 🔥 New function: simulate monitoring a transaction
    function monitorTransaction(
        address _to,
        uint256 _amount,
        bytes32 _txnHash
    ) public {
        // For now we just emit the event
        emit TransactionMonitored(msg.sender, _to, _amount, _txnHash);
    }
}
