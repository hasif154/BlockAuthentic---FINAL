import React, { useState } from 'react';

const API_BASE = 'http://localhost:3001';

interface ProductVerificationProps {
  onBack: () => void;
}

export function ProductVerification({ onBack }: ProductVerificationProps) {
  const [pid, setPid] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const verifyProduct = async () => {
    if (!pid.trim()) return;
    
    setIsLoading(true);
    setError('');
    setVerificationResult(null);
    
    try {
      const response = await fetch(`${API_BASE}/api/verify/${pid.trim()}`);
      const data = await response.json();
      
      if (response.ok) {
        setVerificationResult(data);
      } else {
        setError(data.error || 'Verification failed');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to verify product');
    } finally {
      setIsLoading(false);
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
                <h1 className="text-2xl font-bold">Product Verification</h1>
                <p className="text-gray-400">Verify product authenticity using blockchain</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {/* Input Section */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Product ID (PID)
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={pid}
                    onChange={(e) => setPid(e.target.value)}
                    className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter PID to verify"
                  />
                  <button
                    onClick={verifyProduct}
                    disabled={!pid.trim() || isLoading}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Verifying...' : 'Verify'}
                  </button>
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-4 mb-6 text-red-400">
                {error}
              </div>
            )}

            {/* Verification Result */}
            {verificationResult && (
              <div className="bg-gray-700 rounded-lg p-6">
                {verificationResult.found ? (
                  <div>
                    <div className="flex items-center mb-4">
                      <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                      <h3 className="text-lg font-semibold text-green-400">Product Verified</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400">Product Name</p>
                        <p className="font-medium">{verificationResult.productName}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Model Number</p>
                        <p className="font-medium">{verificationResult.modelNumber}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Manufacturing Date</p>
                        <p className="font-medium">{verificationResult.manufacturingDate}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Batch ID</p>
                        <p className="font-mono text-xs">{verificationResult.batchId}</p>
                      </div>
                    </div>

                    {/* Blockchain Status */}
                    <div className="mt-6 p-4 bg-gray-800 rounded-lg">
                      <h4 className="font-medium mb-3">Blockchain Verification</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center">
                          <div className={`w-2 h-2 rounded-full mr-3 ${
                            verificationResult.blockchainAnchored ? 'bg-green-500' : 'bg-yellow-500'
                          }`}></div>
                          <span>
                            {verificationResult.blockchainAnchored ? 'Anchored to Blockchain' : 'Pending Blockchain Anchor'}
                          </span>
                        </div>
                        
                        {verificationResult.transactionHash && (
                          <div>
                            <p className="text-gray-400">Transaction Hash</p>
                            <p className="font-mono text-xs break-all">{verificationResult.transactionHash}</p>
                          </div>
                        )}
                        
                        {verificationResult.blockNumber && (
                          <div>
                            <p className="text-gray-400">Block Number</p>
                            <p className="font-mono">{verificationResult.blockNumber}</p>
                          </div>
                        )}
                        
                        {verificationResult.blockchainVerified && (
                          <div className="flex items-center text-green-400">
                            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Blockchain Verified
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center mb-4">
                      <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
                      <h3 className="text-lg font-semibold text-red-400">Product Not Found</h3>
                    </div>
                    <p className="text-gray-400">This product ID was not found in our database. It may be counterfeit.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}