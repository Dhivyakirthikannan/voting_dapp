const HDWalletProvider = require('@truffle/hdwallet-provider');

const mnemonic = "cost spoil jewel later never still jeans trade pretty mother spy female";

module.exports = {
  networks: {
    development: {
      provider: () => new HDWalletProvider(mnemonic, "http://127.0.0.1:8545"),
      network_id: "*"
    }
  }
};