// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface IERC20Weight {
    function balanceOf(address account)
        external
        view
        returns (uint256);
}

contract MultiStageVoting is AccessControl, Pausable {

    bytes32 public constant AUDITOR_ROLE =
        keccak256("AUDITOR_ROLE");

    enum WeightRule {
        ONE_PERSON_ONE_VOTE,
        TOKEN_WEIGHT
    }

    struct Election {
        uint256 id;
        string title;
        uint256 startTime;
        uint256 endTime;
        uint256 candidateLimit;
        WeightRule rule;
        bool finalized;
    }

    struct Candidate {
        uint256 id;
        string name;
        string description;
        address applicant;
        bool approved;
        bool rejected;
        uint256 voteCount;
    }

    IERC20Weight public weightToken;

    uint256 public electionCount;

    mapping(uint256 => Election)
        public elections;

    mapping(uint256 => uint256)
        public candidateCount;

    mapping(uint256 => mapping(uint256 => Candidate))
        public candidates;

    mapping(uint256 => mapping(address => bool))
        public hasVoted;

    event ElectionCreated(
        uint256 electionId,
        string title
    );

    event CandidateApplied(
        uint256 electionId,
        uint256 candidateId
    );

    event CandidateReviewed(
        uint256 electionId,
        uint256 candidateId,
        bool approved
    );

    event VoteCast(
        uint256 electionId,
        uint256 candidateId,
        address voter,
        uint256 weight
    );

    event ElectionFinalized(
        uint256 electionId
    );

    constructor(address tokenAddress) {

        _grantRole(
            DEFAULT_ADMIN_ROLE,
            msg.sender
        );

        weightToken =
            IERC20Weight(tokenAddress);
    }

    function createElection(
        string memory title,
        uint256 startTime,
        uint256 endTime,
        uint256 candidateLimit,
        WeightRule rule
    )
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(
            endTime > startTime,
            "invalid time"
        );

        electionCount++;

        elections[electionCount] =
            Election(
                electionCount,
                title,
                startTime,
                endTime,
                candidateLimit,
                rule,
                false
            );

        emit ElectionCreated(
            electionCount,
            title
        );
    }

    function applyCandidate(
        uint256 electionId,
        string memory name,
        string memory desc
    )
        external
    {
        Election memory e =
            elections[electionId];

        require(
            e.id != 0,
            "election not exist"
        );

        require(
            candidateCount[electionId]
                < e.candidateLimit,
            "candidate full"
        );

        candidateCount[electionId]++;

        uint256 id =
            candidateCount[electionId];

        candidates[electionId][id] =
            Candidate(
                id,
                name,
                desc,
                msg.sender,
                false,
                false,
                0
            );

        emit CandidateApplied(
            electionId,
            id
        );
    }

    function reviewCandidate(
        uint256 electionId,
        uint256 candidateId,
        bool approve
    )
        external
        onlyRole(AUDITOR_ROLE)
    {
        Candidate storage c =
            candidates[electionId][candidateId];

        require(
            !c.approved &&
            !c.rejected,
            "reviewed"
        );

        if (approve) {
            c.approved = true;
        } else {
            c.rejected = true;
        }

        emit CandidateReviewed(
            electionId,
            candidateId,
            approve
        );
    }

    function vote(
        uint256 electionId,
        uint256 candidateId
    )
        external
        whenNotPaused
    {
        Election memory e =
            elections[electionId];

        require(
            e.id != 0,
            "not exist"
        );

        require(
            block.timestamp >= e.startTime,
            "not started"
        );

        require(
            block.timestamp <= e.endTime,
            "ended"
        );

        require(
            !hasVoted[electionId][msg.sender],
            "already voted"
        );

        Candidate storage c =
            candidates[electionId][candidateId];

        require(
            c.approved,
            "not approved"
        );

        uint256 weight;

        if (
            e.rule ==
            WeightRule.ONE_PERSON_ONE_VOTE
        ) {
            weight = 1;
        } else {
            weight =
                weightToken.balanceOf(
                    msg.sender
                );
        }

        require(
            weight > 0,
            "no weight"
        );

        hasVoted[electionId][msg.sender] =
            true;

        c.voteCount += weight;

        emit VoteCast(
            electionId,
            candidateId,
            msg.sender,
            weight
        );
    }

    function finalizeElection(
        uint256 electionId
    )
        external
    {
        Election storage e =
            elections[electionId];

        require(
            block.timestamp >
            e.endTime,
            "not ended"
        );

        require(
            !e.finalized,
            "finalized"
        );

        e.finalized = true;

        emit ElectionFinalized(
            electionId
        );
    }

    function pauseVoting()
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _pause();
    }

    function resumeVoting()
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _unpause();
    }

    function getElectionIds()
        external
        view
        returns(uint256[] memory)
    {
        uint256[] memory ids =
            new uint256[](electionCount);

        for(
            uint256 i=1;
            i<=electionCount;
            i++
        ){
            ids[i-1] = i;
        }

        return ids;
    }

    function getCandidateIds(
        uint256 electionId
    )
        external
        view
        returns(uint256[] memory)
    {
        uint256 count =
            candidateCount[electionId];

        uint256[] memory ids =
            new uint256[](count);

        for(
            uint256 i=1;
            i<=count;
            i++
        ){
            ids[i-1] = i;
        }

        return ids;
    }

    function getElection(
        uint256 electionId
    )
        external
        view
        returns(Election memory)
    {
        return elections[electionId];
    }

    function getCandidate(
        uint256 electionId,
        uint256 candidateId
    )
        external
        view
        returns(Candidate memory)
    {
        return candidates[electionId][candidateId];
    }
}