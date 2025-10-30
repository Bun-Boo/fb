import { NextRequest, NextResponse } from 'next/server';
import { extractFacebookIdsBatch, ExtractionResult } from '@/lib/facebook-id-extractor';

interface LinkResult {
  link: string;
  id: string;
  type?: string;
  error?: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { links } = body;

    if (!links || !Array.isArray(links) || links.length === 0) {
      return NextResponse.json({ error: 'Links array is required' }, { status: 400 });
    }

    console.log(`Starting batch processing for ${links.length} links with 2s delay between requests (no caching)`);
    
    // Use alolike.vn API with 2s delay between requests
    const results = await extractFacebookIdsBatch(links);
    
    // Convert to expected format
    const formattedResults: LinkResult[] = results.map((result: ExtractionResult, index: number) => ({
      link: links[index],
      id: result.success ? result.id : '',
      type: result.type,
      error: result.success ? undefined : result.error
    }));
    
    const endTime = Date.now();
    const totalTime = endTime - startTime;
    const avgTimePerLink = totalTime / links.length;
    
    console.log(`Batch processing completed in ${totalTime}ms (avg: ${avgTimePerLink.toFixed(0)}ms per link)`);
    
    return NextResponse.json({ 
      results: formattedResults,
      stats: {
        totalLinks: links.length,
        processingTimeMs: totalTime,
        avgTimePerLinkMs: Math.round(avgTimePerLink),
        successCount: results.filter((r: ExtractionResult) => r.success).length,
        failureCount: results.filter((r: ExtractionResult) => !r.success).length,
        delayBetweenRequests: '2s',
        caching: 'disabled'
      }
    });
  } catch (error) {
    console.error('Error in batch API route:', error);
    return NextResponse.json(
      { error: 'Failed to extract Facebook IDs' }, 
      { status: 500 }
    );
  }
}
