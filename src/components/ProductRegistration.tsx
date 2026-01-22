import React, { useState } from 'react';
import QRCodeGenerator from './QRCodeGenerator';
import { ethers } from 'ethers';

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
const CONTRACT_ADDRESS = "0xaE036c65C649172b43ef7156b009c6221B596B8b";
const CONTRACT_ABI = [
  "function anchorBatch(bytes32 merkleRoot, string memory metadataURI) external",
  "function getBatch(bytes32 merkleRoot) external view returns (string memory metadataURI, address manufacturer, uint256 timestamp)",
  "event BatchAnchored(bytes32 indexed merkleRoot, address indexed manufacturer, string metadataURI, uint256 timestamp)"
];

interface ProductRegistrationProps {
  onBack: () => void;
}

export function ProductRegistration({ onBack }: ProductRegistrationProps) {
  const [formData, setFormData] = useState({
    productName: '',
    manufacturingDate: '',
    modelNumber: '',
    quantity: 1
  });
  const [qrGenerated, setQrGenerated] = useState(false);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [wallet, setWallet] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Connect MetaMask wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      setError('MetaMask not found. Please install MetaMask.');
      return;
    }
    
    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      setWallet(address);
      setError('');
    } catch (err: any) {
      setError('Failed to connect wallet: ' + err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const generateQR = async () => {
    if (!wallet) {
      setError('Please connect your wallet first');
      return;
    }
    
    if (formData.productName && formData.manufacturingDate && formData.modelNumber) {
      setIsLoading(true);
      setError('');
      
      try {
        const quantity = parseInt(formData.quantity);
        
        // Call real API to store in Supabase
        const response = await fetch(`${API_BASE}/api/products`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_name: formData.productName,
            model_number: formData.modelNumber,
            manufacturing_date: formData.manufacturingDate,
            quantity: quantity,
            manufacturer: wallet
          })
        });
        
        if (!response.ok) {
          throw new Error('Failed to generate products');
        }
        
        const result = await response.json();
        
        // Anchor batch to blockchain
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        // Generate merkle root for batch
        const batchData = result.products.map(p => `${p.product_id}|${formData.productName}|${formData.modelNumber}|${formData.manufacturingDate}`).join('');
        const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes(batchData));
        const metadataURI = `batch-${Date.now()}-${quantity}-products`;
        
        console.log('🔗 Anchoring batch to blockchain...');
        const tx = await contract.anchorBatch(merkleRoot, metadataURI, {
          gasLimit: 100000,
          maxFeePerGas: ethers.parseUnits('20', 'gwei'),
          maxPriorityFeePerGas: ethers.parseUnits('2', 'gwei')
        });
        console.log(`⏳ Transaction sent: ${tx.hash}`);
        
        const receipt = await tx.wait();
        console.log(`✅ Batch anchored on blockchain: ${receipt.transactionHash}`);
        
        // Update all products with the same transaction hash
        const generatedProducts = [];
        for (let i = 0; i < result.products.length; i++) {
          const productData = result.products[i];
          const pid = productData.product_id;
          
          // Update Supabase with transaction hash
          try {
            console.log(`📊 Updating product ${pid} with TX: ${receipt.transactionHash}`);
            const updateResponse = await fetch(`${API_BASE}/api/products/${pid}/blockchain`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                txHash: receipt.transactionHash,
                blockNumber: receipt.blockNumber
              })
            });
            
            if (!updateResponse.ok) {
              const errorText = await updateResponse.text();
              console.error('Failed to update blockchain data:', errorText);
            } else {
              console.log('✅ Database updated with blockchain data');
            }
          } catch (updateError) {
            console.error('Error updating database:', updateError);
          }
          
          generatedProducts.push({
            id: `product-${i}`,
            pid: pid,
            batchId: `BATCH-${Date.now()}`,
            product_name: formData.productName,
            manufacturing_date: formData.manufacturingDate,
            model_number: formData.modelNumber,
            txHash: receipt.transactionHash,
            blockNumber: receipt.blockNumber,
            merkleRoot: merkleRoot,
            qr_code: null, // Will use React QR component
            created_at: new Date().toISOString()
          });
        }
        
        setProducts(generatedProducts);
        setQrGenerated(true);
        
      } catch (err: any) {
        console.error('Registration error:', err);
        setError(err.message || 'Failed to generate products');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-gray-700">
            <div className="flex items-center space-x-4">
              <button
                onClick={onBack}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div>
                <h1 className="text-2xl font-bold">Product Registration</h1>
                <p className="text-gray-400">Register your product for blockchain verification</p>
              </div>
            </div>
          </div>

          {!qrGenerated ? (
            /* Registration Form */
            <div className="p-6">
              {/* Wallet Connection */}
              {!wallet ? (
                <div className="mb-6 p-4 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-400 mb-2">Connect Wallet</h3>
                  <p className="text-gray-400 text-sm mb-4">Connect your MetaMask wallet to register products on blockchain</p>
                  <button
                    onClick={connectWallet}
                    disabled={isConnecting}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center"
                  >
                    {isConnecting ? (
                      <>
                        <svg className="w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Connecting...
                      </>
                    ) : (
                      <>
                        🦊 Connect MetaMask
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="mb-6 p-4 bg-green-900/30 border border-green-500/30 rounded-lg">
                  <h3 className="text-lg font-semibold text-green-400 mb-2">✅ Wallet Connected</h3>
                  <p className="text-gray-300 text-sm font-mono break-all">{wallet}</p>
                </div>
              )}
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    Product Name
                  </label>
                  <input
                    type="text"
                    name="productName"
                    value={formData.productName}
                    onChange={handleInputChange}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter product name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Manufacturing Date
                  </label>
                  <input
                    type="date"
                    name="manufacturingDate"
                    value={formData.manufacturingDate}
                    onChange={handleInputChange}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                    </svg>
                    Product Model Number
                  </label>
                  <input
                    type="text"
                    name="modelNumber"
                    value={formData.modelNumber}
                    onChange={handleInputChange}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter model number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    Quantity
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    min="1"
                    max="100"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Number of units"
                  />
                </div>

                {error && (
                  <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                    {error}
                  </div>
                )}

                <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-3 text-blue-400 text-sm">
                  <p><strong>Note:</strong> Each unit will get a unique PID and QR code for blockchain verification.</p>
                </div>

                <button
                  onClick={generateQR}
                  disabled={!wallet || !formData.productName || !formData.manufacturingDate || !formData.modelNumber || isLoading}
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium py-3 rounded-lg hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <svg className="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Generating & Anchoring to Blockchain...
                    </>
                  ) : (
                    'Generate Products'
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Products Display */
            <div className="p-6">
              <div className="mb-6 text-center">
                <p className="text-green-400 font-medium mb-4">
                  {products.length} Product{products.length > 1 ? 's' : ''} Generated Successfully!
                </p>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-4">
                {products.map((product, index) => (
                  <div key={product.id} className="bg-gray-700 rounded-lg p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                      {/* QR Code */}
                      <div className="flex justify-center">
                        <div className="w-32 h-32">
                          <QRCodeGenerator pid={product.pid} />
                        </div>
                      </div>
                      
                      {/* Product Info */}
                      <div className="md:col-span-2">
                        <h4 className="font-semibold text-white mb-3 text-lg">Unit #{index + 1}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-gray-400">Product ID:</span>
                            <p className="font-mono text-blue-400 break-all">{product.pid}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Product Name:</span>
                            <p className="text-white">{product.product_name}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Model:</span>
                            <p className="text-white">{product.model_number}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Date:</span>
                            <p className="text-white">{product.manufacturing_date}</p>
                          </div>
                        </div>
                        {product.txHash && (
                          <div className="mt-3">
                            <span className="text-gray-400 text-xs">Blockchain TX:</span>
                            <a 
                              href={`https://sepolia.etherscan.io/tx/${product.txHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-blue-400 hover:text-blue-300 underline font-mono text-xs break-all mt-1"
                            >
                              {product.txHash}
                            </a>
                          </div>
                        )}
                        <div className="flex items-center mt-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                          <span className="text-xs text-green-400">Stored in Supabase & Blockchain</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex space-x-4 mt-6">
                <button
                  onClick={() => setQrGenerated(false)}
                  className="flex-1 bg-gray-700 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Register More
                </button>
                <button className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors">
                  Download All QR Codes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}