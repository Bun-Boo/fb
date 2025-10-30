import { NextRequest, NextResponse } from 'next/server';
import { extractFacebookId } from '@/lib/facebook-id-extractor';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { link } = body;

    if (!link) {
      return NextResponse.json({ error: 'Link is required' }, { status: 400 });
    }

    console.log('Extracting Facebook ID for link:', link);

    // Use alolike.vn API
    const result = await extractFacebookId(link);
    
    const endTime = Date.now();
    const processingTime = endTime - startTime;
    
    console.log(`Facebook ID extraction completed in ${processingTime}ms`);
    
    if (result.success) {
      return NextResponse.json({
        success: result.id,
        type: result.type,
        processingTimeMs: processingTime
      });
    } else {
      return NextResponse.json({
        error: result.error || 'Failed to extract Facebook ID',
        processingTimeMs: processingTime
      }, { status: 400 });
    }
  } catch (error) {
    console.error('Error in Facebook ID API route:', error);
    return NextResponse.json(
      { error: 'Failed to extract Facebook ID' }, 
      { status: 500 }
    );
  }
}
