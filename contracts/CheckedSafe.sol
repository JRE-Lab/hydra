// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// SAFE: the owner check is there, but in a helper function that the simple scan does not follow.
contract CheckedSafe {
    address public owner = msg.sender;

    receive() external payable {}

    function _onlyOwner() internal view {
        require(msg.sender == owner, "not the owner");
    }

    function setOwner(address newOwner) external {
        _onlyOwner();
        owner = newOwner;
    }

    function withdrawAll(address payable to) external {
        _onlyOwner();
        to.transfer(address(this).balance);
    }
}
