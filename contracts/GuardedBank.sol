// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// SAFE: same risky order as OpenBank, but the lock stops anyone calling back in.
contract GuardedBank {
    mapping(address => uint256) public balances;
    bool private locked;

    modifier oneAtATime() {
        require(!locked, "busy");
        locked = true;
        _;
        locked = false;
    }

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external oneAtATime {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "nothing to withdraw");
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "payment failed");
        balances[msg.sender] = 0;
    }
}
