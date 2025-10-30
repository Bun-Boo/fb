'use client';

import { useState } from 'react';

export default function Home() {
  const [facebookLinks, setFacebookLinks] = useState('');
  const [results, setResults] = useState<Array<{link: string, id: string, error?: string}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [prefixValue, setPrefixValue] = useState('2112');
  const [suffixValue, setSuffixValue] = useState('5000');

  // Function to get Facebook ID from API (single)
  const getFacebookIdFromAPI = async (link: string): Promise<{id: string, error?: string}> => {
    try {
      const response = await fetch('/api/facebook-id', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ link })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        return { id: data.success };
      } else if (data.error) {
        throw new Error(data.error);
      } else {
        throw new Error('API returned no success data');
      }
    } catch (error) {
      console.error('Error calling API:', error);
      return { 
        id: '', 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  };

  const handleProcessLinks = async () => {
    if (!facebookLinks.trim()) {
      alert('Vui lòng nhập ít nhất một link Facebook');
      return;
    }

    setIsLoading(true);
    setResults([]);
    setProgress('Đang chuẩn bị...');

    // Split links by newline and filter out empty lines
    const links = facebookLinks
      .split('\n')
      .map(link => link.trim())
      .filter(link => link.length > 0);

    const newResults: Array<{link: string, id: string, error?: string}> = [];

    // Process each link sequentially (but with cached session)
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      setProgress(`Đang xử lý link ${i + 1}/${links.length}...`);
      
      const result = await getFacebookIdFromAPI(link);
      newResults.push({
        link: link,
        id: result.id,
        error: result.error
      });
      
      // Update results progressively
      setResults([...newResults]);
      
      // Small delay between requests to avoid rate limiting
      if (i < links.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    setProgress('');
    setIsLoading(false);
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Đã copy vào clipboard!');
    }).catch(() => {
      alert('Không thể copy vào clipboard');
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-9xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-800 text-center mb-8">
            Facebook ID Extractor
          </h1>
          
          <div className="space-y-6">
            {/* Input Section */}
            <div className="bg-gray-50 rounded-lg p-6">
              <label htmlFor="facebook-links" className="block text-sm font-semibold text-gray-800 mb-2">
                Nhập link Facebook (mỗi link một dòng):
              </label>
              <div className="space-y-3">
                <textarea
                  id="facebook-links"
                  value={facebookLinks}
                  onChange={(e) => setFacebookLinks(e.target.value)}
                  placeholder={`https://www.facebook.com/share/1CgLQCh3nd/?mibextid=wwXIfr
https://www.facebook.com/share/1FLqsqmrvn/?mibextid=wwXIfr
https://www.facebook.com/share/1FoQDMH1Ew/?mibextid=wwXIfr`}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm text-gray-800 bg-white"
                />
                
                {/* Format Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prefix-value" className="block text-sm font-semibold text-gray-700 mb-1">
                      Prefix (2112):
                    </label>
                    <input
                      id="prefix-value"
                      type="text"
                      value={prefixValue}
                      onChange={(e) => setPrefixValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-black "
                      placeholder="2112"
                    />
                  </div>
                  <div>
                    <label htmlFor="suffix-value" className="block text-sm font-semibold text-gray-700 mb-1">
                      Suffix (5000):
                    </label>
                    <input
                      id="suffix-value"
                      type="text"
                      value={suffixValue}
                      onChange={(e) => setSuffixValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-black"
                      placeholder="5000"
                    />
                  </div>
                </div>
                <button
                  onClick={handleProcessLinks}
                  disabled={isLoading}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {isLoading ? 'Đang xử lý...' : `Lấy ID cho ${facebookLinks.split('\n').filter(l => l.trim()).length} link`}
                </button>
                
                {/* Progress indicator */}
                {progress && (
                  <div className="text-center text-sm text-blue-600 font-medium">
                    {progress}
                  </div>
                )}
              </div>
            </div>

            {/* Results Section - Side by Side */}
            {(facebookLinks.trim() || results.length > 0) && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-900">
                  Kết quả:
                </h3>
                
                {/* Side by Side Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Format 2112|(link)|5000 */}
                  {facebookLinks.trim() && (
                    <div className="bg-purple-50 rounded-lg p-6">
                      <h4 className="text-md font-semibold text-purple-800 mb-3">
                        Format {prefixValue}|(link)|{suffixValue}:
                      </h4>
                      <div className="space-y-2">
                        <textarea
                          value={facebookLinks
                            .split('\n')
                            .map(link => link.trim())
                            .filter(link => link.length > 0)
                            .map(link => `${prefixValue}|${link}|${suffixValue}`)
                            .join('\n')}
                          readOnly
                          rows={8}
                          className="w-full px-4 py-3 bg-white border border-purple-300 rounded-md font-mono text-sm text-gray-800 resize-none overflow-y-auto"
                        />
                        <button
                          onClick={() => handleCopyToClipboard(
                            facebookLinks
                              .split('\n')
                              .map(link => link.trim())
                              .filter(link => link.length > 0)
                              .map(link => `${prefixValue}|${link}|${suffixValue}`)
                              .join('\n')
                          )}
                          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors text-sm font-medium"
                        >
                          Copy Format {prefixValue}|(link)|{suffixValue}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Facebook IDs Results */}
                  {results.length > 0 && (
                    <div className="bg-green-50 rounded-lg p-6">
                      <h4 className="text-md font-semibold text-green-800 mb-3">
                        Tất cả Facebook ID:
                      </h4>
                      <div className="space-y-2">
                        <textarea
                          value={results.filter(r => !r.error).map(r => r.id).join('\n')}
                          readOnly
                          rows={8}
                          className="w-full px-4 py-3 bg-white border border-green-300 rounded-md font-mono text-sm text-gray-800 resize-none overflow-y-auto"
                        />
                        <button
                          onClick={() => handleCopyToClipboard(results.filter(r => !r.error).map(r => r.id).join('\n'))}
                          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                        >
                          Copy Tất Cả ID
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Error Results */}
                {results.some(r => r.error) && (
                  <div className="bg-red-50 rounded-lg p-6">
                    <h4 className="text-md font-semibold text-red-800 mb-3">
                      Link có lỗi:
                    </h4>
                    <div className="space-y-2">
                      {results.filter(r => r.error).map((result, index) => (
                        <div key={index} className="text-sm">
                          <div className="font-mono text-xs break-all text-gray-700 bg-gray-100 p-2 rounded mb-1">
                            {result.link}
                          </div>
                          <div className="text-red-700">
                            <strong>Lỗi:</strong> {result.error}
                          </div>
                        </div>
                      ))}
                    </div>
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