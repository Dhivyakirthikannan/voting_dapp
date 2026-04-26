import Web3 from "web3";

let web3;
let account;

export async function connectWallet() {
  if (window.ethereum) {
    web3 = new Web3(window.ethereum);

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    account = accounts[0];

    console.log("Connected account:", account);

    return { web3, account };
  } else {
    alert("Please install MetaMask");
  }
}

export { web3, account };