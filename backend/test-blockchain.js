import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

async function testBlockchainConnection() {
  try {
    console.log('🔍 Testing blockchain connection...');
    
    // Test RPC connection
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC);
    const network = await provider.getNetwork();
    console.log('✅ Connected to network:', network.name, 'Chain ID:', network.chainId.toString());
    
    // Test private key
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    console.log('✅ Wallet address:', wallet.address);
    
    // Check balance
    const balance = await provider.getBalance(wallet.address);
    console.log('💰 Balance:', ethers.formatEther(balance), 'ETH');
    
    if (balance === 0n) {
      console.log('❌ No ETH for gas fees! Need to fund wallet.');
      return false;
    }
    
    // Test contract exists
    const contractAddress = process.env.ANCHOR_CONTRACT_ADDRESS;
    const code = await provider.getCode(contractAddress);
    
    if (code === '0x') {
      console.log('❌ No contract deployed at:', contractAddress);
      return false;
    } else {
      console.log('✅ Contract found at:', contractAddress);
    }
    
    return true;
  } catch (error) {
    console.error('❌ Blockchain test failed:', error.message);
    return false;
  }
}

testBlockchainConnection();