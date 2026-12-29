// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// BUG: anyone can make themselves the owner, then take the money.
contract OpenSafe {
    address public owner = msg.sender;

    receive() external payable {}

    function setOwner(address newOwner) external {
        owner = newOwner;
    }

    function withdrawAll(address payable to) external {
        require(msg.sender == owner, "not the owner");
        to.transfer(address(this).balance);
    }
}
