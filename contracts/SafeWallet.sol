// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// SAFE: uses tx.origin only to refuse contracts, and still checks the real caller.
contract SafeWallet {
    address public owner = msg.sender;

    receive() external payable {}

    function pay(address payable to, uint256 amount) external {
        require(msg.sender == tx.origin, "no contracts");
        require(msg.sender == owner, "not the owner");
        to.transfer(amount);
    }
}
