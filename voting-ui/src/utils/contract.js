import Web3 from 'web3';
import VotingContract from '../contracts/Voting.json';

let web3 = null;
let contract = null;

export const initWeb3 = async () => {
  if (web3) return web3;
  
  try {
    if (window.ethereum) {
      web3 = new Web3(window.ethereum);
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      console.log("✅ Connected to MetaMask");
    } else {
      web3 = new Web3('http://localhost:8545');
      console.log("✅ Connected to Ganache");
    }
    return web3;
  } catch (error) {
    console.error("Web3 init failed:", error);
    throw error;
  }
};

export const getContract = () => {
  if (!web3) {
    throw new Error("Web3 not initialized. Call initWeb3 first.");
  }
  
  if (!contract) {
    const networkId = 1337;
    const deployedNetwork = VotingContract.networks[networkId];
    
    if (!deployedNetwork) {
      throw new Error("Contract not deployed. Run truffle migrate --reset");
    }
    
    contract = new web3.eth.Contract(
      VotingContract.abi,
      deployedNetwork.address
    );
    console.log("✅ Contract at:", deployedNetwork.address);
  }
  return contract;
};

export const getGanacheAccount = async () => {
  if (!web3) await initWeb3();
  const accounts = await web3.eth.getAccounts();
  if (accounts.length === 0) throw new Error("No accounts");
  return accounts[0];
};

// SIMPLE WORKING TRANSACTION - NO EIP-1559, NO BigInt ERRORS
export const sendTransaction = async (method, from, ...params) => {
  try {
    const contractInstance = getContract();
    
    // Get the encoded data
    const data = method(...params).encodeABI();
    
    // Get gas price as string (no BigInt issues)
    const gasPrice = await web3.eth.getGasPrice();
    
    // Estimate gas with buffer
    let gasEstimate = 300000;
    try {
      const estimate = await method(...params).estimateGas({ from });
      gasEstimate = Math.floor(Number(estimate) * 1.2);
    } catch (e) {
      console.log("Using default gas:", gasEstimate);
    }
    
    console.log("Sending tx:", {
      from,
      to: contractInstance.options.address,
      gas: gasEstimate,
      gasPrice: gasPrice
    });
    
    // Send with legacy params
    const tx = await web3.eth.sendTransaction({
      from: from,
      to: contractInstance.options.address,
      data: data,
      gas: gasEstimate,
      gasPrice: gasPrice
    });
    
    console.log("✅ Tx hash:", tx.transactionHash);
    return tx;
    
  } catch (error) {
    console.error("Tx failed:", error);
    throw error;
  }
};

export default { initWeb3, getContract, getGanacheAccount, sendTransaction };