// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Used only inside HYDRA's private in-memory chain to test a suspected bug.
contract Attacker {
    address private target;
    bytes private again;
    uint256 private repeats;

    constructor() payable {}

    /// Optionally pays in, then calls the suspect function. If paid, calls it again.
    function run(address to, bytes calldata payIn, uint256 value, bytes calldata suspect, uint256 times) external {
        if (payIn.length > 0) {
            (bool paid, ) = to.call{value: value}(payIn);
            require(paid, "pay-in failed");
        }
        target = to;
        again = suspect;
        repeats = times;
        (bool ok, ) = to.call(suspect);
        require(ok, "suspect call failed");
    }

    receive() external payable {
        if (repeats > 0) {
            repeats--;
            (bool ok, ) = target.call(again);
            ok; // the last repeat may fail, and that is fine
        }
    }
}
