const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MultiStageVoting", function () {

    let token;
    let voting;

    let owner;
    let auditor;
    let voter;

    beforeEach(async function () {

        [owner, auditor, voter] =
            await ethers.getSigners();

        const VotingToken =
            await ethers.getContractFactory(
                "VotingToken"
            );

        token =
            await VotingToken.deploy();

        await token.waitForDeployment();

        const MultiStageVoting =
            await ethers.getContractFactory(
                "MultiStageVoting"
            );

        voting =
            await MultiStageVoting.deploy(
                await token.getAddress()
            );

        await voting.waitForDeployment();

        const role =
            await voting.AUDITOR_ROLE();

        await voting.grantRole(
            role,
            auditor.address
        );
    });

    it("管理员创建活动", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Student Union",
            now,
            now + 3600,
            5,
            0
        );

        expect(
            await voting.electionCount()
        ).to.equal(1);
    });

    it("候选人申请", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        expect(
            await voting.candidateCount(1)
        ).to.equal(1);
    });

    it("审核员审核候选人", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        await voting.connect(auditor)
            .reviewCandidate(
                1,
                1,
                true
            );

        const candidate =
            await voting.getCandidate(
                1,
                1
            );

        expect(candidate.approved)
            .to.equal(true);
    });

    it("非审核员不能审核", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        await expect(
            voting.connect(voter)
                .reviewCandidate(
                    1,
                    1,
                    true
                )
        ).to.be.reverted;
    });

    it("成功投票", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        await voting.connect(auditor)
            .reviewCandidate(
                1,
                1,
                true
            );

        await voting.connect(voter)
            .vote(
                1,
                1
            );

        const candidate =
            await voting.getCandidate(
                1,
                1
            );

        expect(candidate.voteCount)
            .to.equal(1);
    });

    it("重复投票失败", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        await voting.connect(auditor)
            .reviewCandidate(
                1,
                1,
                true
            );

        await voting.connect(voter)
            .vote(
                1,
                1
            );

        await expect(
            voting.connect(voter)
                .vote(
                    1,
                    1
                )
        ).to.be.reverted;
    });

    it("暂停后禁止投票", async function () {

        const now =
            Math.floor(Date.now()/1000);

        await voting.createElection(
            "Vote",
            now,
            now + 3600,
            5,
            0
        );

        await voting.connect(voter)
            .applyCandidate(
                1,
                "Alice",
                "Leader"
            );

        await voting.connect(auditor)
            .reviewCandidate(
                1,
                1,
                true
            );

        await voting.pauseVoting();

        await expect(
            voting.connect(voter)
                .vote(
                    1,
                    1
                )
        ).to.be.reverted;
    });

});