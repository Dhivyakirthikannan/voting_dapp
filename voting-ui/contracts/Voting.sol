// SPDX-License-Identifier: MIT
pragma solidity ^0.5.16;

contract Voting {
    string public candidate1 = "Nivethitha E";
    string public candidate2 = "Madhumitha S";
    string public candidate3 = "Harshetha V";
    
    uint256 public votes1;
    uint256 public votes2;
    uint256 public votes3;
    
    address public admin;
    bool public votingActive;
    uint256 public votingEndTime;
    
    mapping(address => bool) public hasVoted;
    
    constructor() public {
        admin = msg.sender;
        votingActive = true;
        votingEndTime = block.timestamp + 300 minutes;
    }
    
    function startVoting(uint256 durationInMinutes) public {
        require(msg.sender == admin, "Only admin");
        require(!votingActive, "Already active");
        votingActive = true;
        votingEndTime = block.timestamp + (durationInMinutes * 1 minutes);
    }
    
    function voteForCandidate(uint candidateNumber) public {
        require(votingActive, "Voting not active");
        require(block.timestamp < votingEndTime, "Voting ended");
        require(!hasVoted[msg.sender], "Already voted");
        require(candidateNumber >= 1 && candidateNumber <= 3, "Invalid");
        
        hasVoted[msg.sender] = true;
        
        if (candidateNumber == 1) {
            votes1++;
        } else if (candidateNumber == 2) {
            votes2++;
        } else if (candidateNumber == 3) {
            votes3++;
        }
    }
    
    function getVotes(uint candidateNumber) public view returns (uint256) {
        if (candidateNumber == 1) return votes1;
        if (candidateNumber == 2) return votes2;
        if (candidateNumber == 3) return votes3;
        return 0;
    }
    
    function getVotingStatus() public view returns (bool active, uint256 remaining) {
        if (votingActive && block.timestamp < votingEndTime) {
            return (true, votingEndTime - block.timestamp);
        }
        return (false, 0);
    }
}