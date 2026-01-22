import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

const API_BASE = 'http://localhost:3001';

interface ProductData {
  pid: string;
  productName: string;
  manufacturingDate: string;
  modelNumber: string;
  createdAt: string;
  batchId?: string;
  blockchainAnchored?: boolean;
}

export function VerifyPage() {
  const [searchParams] = useSearchParams();
  const [productData, setProductData] = useState<ProductData | null>(null);
  const [isVerified, setIsVerified] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const pid = searchParams.get('pid');

  useEffect(() => {
    if (pid) {
      verifyProduct(pid);
    } else {
      setError('No Product ID provided');
      setLoading(false);
    }
  }, [pid]);

  const verifyProduct = async (productId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/api/verify/${productId}`);
      const result = await response.json();
      
      if (result.verified && result.supabase) {
        setProductData({
          pid: result.supabase.product_id,
          productName: result.supabase.product_name,
          manufacturingDate: result.supabase.manufacturing_date,
          modelNumber: result.supabase.model_number,
          createdAt: result.supabase.created_at,
          batchId: result.supabase.batch_id,
          blockchainAnchored: result.blockchain ? true : false
        });
        setIsVerified(true);
      } else {
        setIsVerified(false);
        setError('Product not verified or not found');
      }
    } catch (err) {
      setIsVerified(false);
      setError('Failed to verify product. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
          <p>Verifying product...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          <div className="p-6 text-center">
            <div className="mb-6">
              {isVerified ? (
                <div className="w-20 h-20 mx-auto bg-green-900/30 rounded-full flex items-center justify-center border border-green-500/30 mb-4">
                  <svg className="w-10 h-10 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              ) : (
                <div className="w-20 h-20 mx-auto bg-red-900/30 rounded-full flex items-center justify-center border border-red-500/30 mb-4">
                  <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}
              
              <h1 className={`text-2xl font-bold mb-2 ${isVerified ? 'text-green-400' : 'text-red-400'}`}>
                {isVerified ? 'Product Verified!' : 'Verification Failed'}
              </h1>
              
              <p className="text-gray-400">
                {isVerified 
                  ? 'This product is authentic and registered in our database'
                  : error || 'This product could not be verified or may be counterfeit'
                }
              </p>
            </div>

            {isVerified && productData && (
              <div className="bg-gray-700 rounded-lg p-6 text-left">
                <h2 className="font-semibold mb-4 text-center text-white">Product Information</h2>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                    </svg>
                    <div>
                      <p className="text-sm text-gray-400">Product ID</p>
                      <p className="font-medium font-mono text-sm">{productData.pid}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    <div>
                      <p className="text-sm text-gray-400">Product Name</p>
                      <p className="font-medium">{productData.productName}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <div>
                      <p className="text-sm text-gray-400">Manufacturing Date</p>
                      <p className="font-medium">{productData.manufacturingDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                    </svg>
                    <div>
                      <p className="text-sm text-gray-400">Model Number</p>
                      <p className="font-medium">{productData.modelNumber}</p>
                    </div>
                  </div>
                  {productData.batchId && (
                    <div className="flex items-center space-x-3">
                      <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <div>
                        <p className="text-sm text-gray-400">Batch ID</p>
                        <p className="font-medium font-mono text-sm">{productData.batchId}</p>
                      </div>
                    </div>
                  )}
                  {productData.blockchainAnchored && (
                    <div className="flex items-center space-x-3">
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <div>
                        <p className="text-sm text-gray-400">Blockchain Status</p>
                        <p className="font-medium text-green-400">Verified on Blockchain</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6">
              <button
                onClick={() => window.location.href = '/'}
                className="bg-blue-600 text-white font-medium py-3 px-8 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}