// Test script for Facebook ID Extractor
const API_BASE = 'http://localhost:3000';

async function testSingleAPI() {
  console.log('🔗 Testing Single Link API...');
  
  const testLink = 'https://www.facebook.com/share/1CgLQCh3nd/?mibextid=wwXIfr';
  
  try {
    const response = await fetch(`${API_BASE}/api/facebook-id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ link: testLink })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Single API Success:');
      console.log(`   ID: ${data.success}`);
      console.log(`   Type: ${data.type}`);
      console.log(`   Time: ${data.processingTimeMs}ms`);
    } else {
      console.log('❌ Single API Error:', data.error);
    }
  } catch (error) {
    console.log('❌ Single API Failed:', error.message);
  }
  
  console.log('');
}

async function testBatchAPI() {
  console.log('📦 Testing Batch API...');
  
  const testLinks = [
    'https://www.facebook.com/share/1CgLQCh3nd/?mibextid=wwXIfr',
    'https://www.facebook.com/share/1CM4z1BEed/?mibextid=wwXIfr',
    'https://www.facebook.com/share/1FoQDMH1Ew/?mibextid=wwXIfr'
  ];
  
  try {
    const response = await fetch(`${API_BASE}/api/facebook-ids-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ links: testLinks })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Batch API Success:');
      console.log(`   Total Links: ${data.stats.totalLinks}`);
      console.log(`   Success: ${data.stats.successCount}`);
      console.log(`   Failed: ${data.stats.failureCount}`);
      console.log(`   Total Time: ${data.stats.processingTimeMs}ms`);
      console.log(`   Avg Time: ${data.stats.avgTimePerLinkMs}ms per link`);
      console.log(`   Delay: ${data.stats.delayBetweenRequests}`);
      
      console.log('\n📋 Results:');
      data.results.forEach((result, index) => {
        if (result.id) {
          console.log(`   ${index + 1}. ${result.link} → ${result.id} (${result.type})`);
        } else {
          console.log(`   ${index + 1}. ${result.link} → ERROR: ${result.error}`);
        }
      });
    } else {
      console.log('❌ Batch API Error:', data.error);
    }
  } catch (error) {
    console.log('❌ Batch API Failed:', error.message);
  }
  
  console.log('');
}

async function runTests() {
  console.log('🚀 Facebook ID Extractor Test');
  console.log('=' .repeat(40));
  console.log('📝 Features:');
  console.log('   - alolike.vn API implementation');
  console.log('   - 2s delay between requests');
  console.log('   - No caching (fresh requests)');
  console.log('   - Clean and simple');
  console.log('');
  
  await testSingleAPI();
  await testBatchAPI();
  
  console.log('✨ Test completed!');
}

// Run tests
runTests().catch(console.error);
