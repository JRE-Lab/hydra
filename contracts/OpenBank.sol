// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// BUG: pays out before it updates the balance, so a contract can call back in and be paid again.
contract OpenBank {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "nothing to withdraw");
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "payment failed");
        balances[msg.sender] = 0;
    }
}
