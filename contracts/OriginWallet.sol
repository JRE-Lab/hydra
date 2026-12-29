// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// BUG: checks who started the transaction, not who is calling.
// If the owner is tricked into using a hostile contract, that contract can empty the wallet.
contract OriginWallet {
    address public owner = msg.sender;

    receive() external payable {}

    function pay(address payable to, uint256 amount) external {
        require(tx.origin == owner, "not the owner");
        to.transfer(amount);
    }
}
