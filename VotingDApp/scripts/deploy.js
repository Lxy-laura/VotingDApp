const hre = require("hardhat");

async function main() {

    console.log("开始部署...");

    // 部署代币
    const VotingToken =
        await hre.ethers.getContractFactory(
            "VotingToken"
        );

    const token =
        await VotingToken.deploy();

    await token.waitForDeployment();

    const tokenAddress =
        await token.getAddress();

    console.log(
        "VotingToken:",
        tokenAddress
    );

    // 部署投票合约
    const MultiStageVoting =
        await hre.ethers.getContractFactory(
            "MultiStageVoting"
        );

    const voting =
        await MultiStageVoting.deploy(
            tokenAddress
        );

    await voting.waitForDeployment();

    const votingAddress =
        await voting.getAddress();

    console.log(
        "MultiStageVoting:",
        votingAddress
    );

    console.log("部署完成");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});