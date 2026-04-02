require('@nomicfoundation/hardhat-toolbox');
require('dotenv').config();

module.exports = {
  solidity: '0.8.19',
  networks: {
    mumbai: {
      url: process.env.POLYGON_RPC_URL || 'https://rpc-mumbai.maticvigil.com',
      accounts: process.env.POLYGON_PRIVATE_KEY ? [process.env.POLYGON_PRIVATE_KEY] : [],
      chainId: 80001
    },
    hardhat: {
      chainId: 31337
    }
  }
};
