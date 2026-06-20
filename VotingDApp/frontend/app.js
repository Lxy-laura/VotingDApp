let provider;
let signer;
let contract;

const CONTRACT_ADDRESS =
"0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

const ABI = [
"function createElection(string,uint256,uint256,uint256,uint8)",
"function applyCandidate(uint256,string,string)",
"function reviewCandidate(uint256,uint256,bool)",
"function vote(uint256,uint256)",

"function getElectionIds() view returns(uint256[] memory)",
"function getCandidateIds(uint256) view returns(uint256[] memory)",

"function getCandidate(uint256,uint256) view returns(tuple(uint256,string,string,address,bool,bool,uint256))"
];

document.getElementById("connectBtn").onclick = connectWallet;
document.getElementById("loadElectionBtn").onclick = loadElections;
document.getElementById("loadCandidateBtn").onclick = loadCandidates;
document.getElementById("voteBtn").onclick = vote;

async function connectWallet() {

    provider = new ethers.BrowserProvider(window.ethereum);

    await provider.send("eth_requestAccounts", []);

    signer = await provider.getSigner();

    contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        ABI,
        signer
    );

    document.getElementById("account").innerText =
        await signer.getAddress();
}

async function loadElections() {

    try {

        const ids = await contract.getElectionIds();

        let html = "";

        for (const id of ids) {

            html += `
                <div>
                    <p>活动ID: ${id.toString()}</p>
                </div>
            `;
        }

        document.getElementById("elections").innerHTML = html;

    } catch (err) {

        console.error(err);
        document.getElementById("elections").innerHTML =
            "加载失败：" + (err.shortMessage || err.message);
    }
}

async function loadCandidates() {

    try {

        const electionId =
            document.getElementById("electionIdInput").value;

        const ids =
            await contract.getCandidateIds(electionId);

        let html = "";

        for (const id of ids) {

            const c =
                await contract.getCandidate(electionId, id);

            html += `
            <div>
                <p>ID: ${c[0].toString()}</p>
                <p>姓名: ${c[1]}</p>
                <p>简介: ${c[2]}</p>
                <p>审核通过: ${c[4]}</p>
                <p>票数: ${c[6].toString()}</p>
                <hr>
            </div>
            `;
        }

        document.getElementById("candidates").innerHTML = html;

    } catch (err) {

        console.error(err);
        document.getElementById("candidates").innerHTML =
            "加载失败：" + (err.shortMessage || err.message);
    }
}

async function vote() {

    try {

        const electionId =
            document.getElementById("voteElectionId").value;

        const candidateId =
            document.getElementById("voteCandidateId").value;

        const tx =
            await contract.vote(electionId, candidateId);

        await tx.wait();

        document.getElementById("message").innerText =
            "投票成功";

    } catch (err) {

        document.getElementById("message").innerText =
            err.shortMessage || err.message;
    }
}