'use client';

import { useState } from 'react';

export default function Home() {
  const [facebookLinks, setFacebookLinks] = useState('');
  const [viaFbRaw, setViaFbRaw] = useState('');
  const [viaFbReduced, setViaFbReduced] = useState('');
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

  // Convert lines from via_fb.txt style to via_fb_rut_gon.txt style
  const convertViaFbToReduced = () => {
    if (!viaFbRaw.trim()) {
      alert('Vui lòng nhập dữ liệu từ via_fb.txt');
      return;
    }

    const allowedKeys = new Set(['wd', 'datr', 'fr', 'sb', 'xs', 'pas', 'ps_l', 'ps_n', 'c_user']);

    const lines = viaFbRaw
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);

    const reduced = lines.map(line => {
      // Expect format: userId|shortCode|cookies...|token|
      const parts = line.split('|');
      const userId = parts[0]?.trim() || '';
      let cookiesSection = '';
      
      if (parts.length >= 3) {
        // Format: userId|shortCode|cookies|token| (or similar)
        // Cookies are between index 2 and the last part before token
        // Token typically starts with EAAAA and is the last significant part
        // Find where token starts (usually the last part that starts with EAAAA)
        let tokenIndex = parts.length - 1;
        for (let i = parts.length - 1; i >= 2; i--) {
          if (parts[i]?.trim().startsWith('EAAAA')) {
            tokenIndex = i;
            break;
          }
        }
        
        // Cookies section is everything from index 2 to tokenIndex (exclusive)
        if (tokenIndex > 2) {
          cookiesSection = parts.slice(2, tokenIndex).join('|');
        } else {
          // If no token found, take everything after index 2 except last empty part
          const sliceEnd = parts[parts.length - 1]?.trim() === '' ? parts.length - 1 : parts.length;
          cookiesSection = parts.slice(2, sliceEnd).join('|');
        }
        
        // Remove trailing pipe if present
        if (cookiesSection.endsWith('|')) {
          cookiesSection = cookiesSection.slice(0, -1);
        }
      } else {
        // If the line seems already reduced (no pipes like the source), treat all as cookie section
        cookiesSection = line;
      }

      // Parse cookie pairs split by ';' (preserve original order)
      const tokens = cookiesSection
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const outputTokens: string[] = [];
      let hadCUser = false;

      for (const token of tokens) {
        const eqIdx = token.indexOf('=');
        if (eqIdx === -1) continue;
        const key = token.slice(0, eqIdx).trim();
        const value = token.slice(eqIdx + 1).trim();
        if (!allowedKeys.has(key)) continue;

        if (key === 'c_user') {
          hadCUser = true;
          const val = userId || value;
          if (val) outputTokens.push(`c_user=${val}`);
        } else {
          outputTokens.push(`${key}=${value}`);
        }
      }

      if (!hadCUser) {
        const val = userId;
        if (val) outputTokens.push(`c_user=${val}`);
      }

      return outputTokens.join('; ');
    }).join('\n');

    setViaFbReduced(reduced);
  };

  const handleCopyToClipboard = (text: string) => {
    // Check if clipboard API is available
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        alert('Đã copy vào clipboard!');
      }).catch(() => {
        // Fallback to old method if clipboard API fails
        fallbackCopyTextToClipboard(text);
      });
    } else {
      // Fallback for browsers that don't support clipboard API
      fallbackCopyTextToClipboard(text);
    }
  };

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        alert('Đã copy vào clipboard!');
      } else {
        alert('Không thể copy vào clipboard. Vui lòng copy thủ công.');
      }
    } catch {
      alert('Không thể copy vào clipboard. Vui lòng copy thủ công.');
    } finally {
      document.body.removeChild(textArea);
    }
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: Facebook links */}
                <div>
                  <label htmlFor="facebook-links" className="block text-sm font-semibold text-gray-800 mb-2">
                    Nhập link Facebook (mỗi link một dòng hoặc nhiều link trên 1 dòng, cách nhau bởi xuống dòng):
                  </label>
                  <textarea
                    id="facebook-links"
                    value={facebookLinks}
                    onChange={(e) => setFacebookLinks(e.target.value)}
                    placeholder={`https://www.facebook.com/share/1CgLQCh3nd/?mibextid=wwXIfr\nhttps://www.facebook.com/share/1FLqsqmrvn/?mibextid=wwXIfr\nhttps://www.facebook.com/share/1FoQDMH1Ew/?mibextid=wwXIfr`}
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm text-gray-800 bg-white"
                  />

                  {/* Format Settings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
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
                    className="w-full mt-3 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    {isLoading ? 'Đang xử lý...' : `Lấy ID cho ${facebookLinks.split('\n').filter(l => l.trim()).length} link`}
                  </button>
                  {progress && (
                    <div className="text-center text-sm text-blue-600 font-medium mt-2">
                      {progress}
                    </div>
                  )}
                </div>

                {/* Right: via_fb converter */}
                <div>
                  <label htmlFor="viafb-raw" className="block text-sm font-semibold text-gray-800 mb-2">
                    Dán nội dung từ via fb (mỗi dòng 1 bản ghi):
                  </label>
                  <textarea
                    id="viafb-raw"
                    value={viaFbRaw}
                    onChange={(e) => setViaFbRaw(e.target.value)}
                    placeholder={`61582912718551|XQ...|wd=...; datr=...; fr=...; sb=...; xs=...; pas=61582912718551:...; c_user=61582912718551|EAAAA...|\n61583087010374|Qm...|wd=...; datr=...; sb=...; xs=...; c_user=61583087010374|EAAAA...|`}
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm text-gray-800 bg-white"
                  />
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      onClick={convertViaFbToReduced}
                      className="px-5 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors text-sm font-medium"
                    >
                      Chuyển sang via fb rut gọn
                    </button>
                    {viaFbReduced && (
                      <button
                        onClick={() => handleCopyToClipboard(viaFbReduced)}
                        className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors text-sm font-medium"
                      >
                        Copy kết quả
                      </button>
                    )}
                  </div>
                  {viaFbReduced && (
                    <textarea
                      value={viaFbReduced}
                      readOnly
                      rows={8}
                      className="w-full mt-3 px-4 py-3 bg-white border border-indigo-300 rounded-md font-mono text-sm text-gray-800 resize-none overflow-y-auto"
                    />
                  )}
                </div>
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