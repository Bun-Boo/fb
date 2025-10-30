/**
 * Facebook ID Extractor - Clean Implementation
 * Uses alolike.vn API with exact curl command
 */

export interface ExtractionResult {
  id: string;
  type: 'post' | 'page' | 'unknown';
  success: boolean;
  error?: string;
  timestamp?: number;
}

// No caching - always make fresh requests
const REQUEST_DELAY = 2000; // 2 seconds delay between requests

/**
 * Extract Facebook ID using alolike.vn API
 */
export async function extractFacebookId(url: string): Promise<ExtractionResult> {
  try {
    console.log('Extracting Facebook ID for:', url);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    // Exact headers from curl command
    const response = await fetch(`https://alolike.vn/api/v1/tools/get-uidv2?link=${encodeURIComponent(url)}`, {
      method: 'GET',
      headers: {
        'accept': 'application/json, text/javascript, */*; q=0.01',
        'accept-language': 'vi,en-US;q=0.9,en;q=0.8',
        'priority': 'u=1, i',
        'referer': 'https://alolike.vn/get-id-fb/',
        'sec-ch-ua': '"Google Chrome";v="141", "Not?A_Brand";v="8", "Chromium";v="141"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"macOS"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-origin',
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
        'x-requested-with': 'XMLHttpRequest'
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.text();
    console.log('API response:', data);
    
    // Parse JSON response
    const jsonData = JSON.parse(data);
    
    // Handle the response format from alolike.vn
    if (jsonData.status === 'success' && jsonData.data && jsonData.data.id) {
      const result: ExtractionResult = {
        id: jsonData.data.id,
        type: 'page', // alolike.vn returns page IDs
        success: true
      };
      
      return result;
    }

    return {
      id: '',
      type: 'unknown',
      success: false,
      error: 'No ID found in API response'
    };

  } catch (error) {
    console.error('API error:', error);
    return {
      id: '',
      type: 'unknown',
      success: false,
      error: error instanceof Error ? error.message : 'API failed'
    };
  }
}

/**
 * Batch extract multiple URLs with 2s delay between requests (no caching)
 */
export async function extractFacebookIdsBatch(urls: string[]): Promise<ExtractionResult[]> {
  const results: ExtractionResult[] = [];
  
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    console.log(`Processing ${i + 1}/${urls.length}: ${url}`);
    
    const result = await extractFacebookId(url);
    results.push(result);
    
    // Add 2s delay between requests (except for the last one)
    if (i < urls.length - 1) {
      console.log(`Waiting ${REQUEST_DELAY}ms (${REQUEST_DELAY/1000}s) before next request...`);
      await new Promise(resolve => setTimeout(resolve, REQUEST_DELAY));
    }
  }
  
  return results;
}

// Cache functions removed - no caching enabled
