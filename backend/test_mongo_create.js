require('dotenv').config();
const mongodb = require('./src/rag_pipeline/config/mongodb');
const testcaseService = require('./src/services/testcaseService');

(async () => {
  try {
    console.log('\n🧪 Testing MongoDB test case creation...\n');
    
    // Connect to MongoDB first
    console.log('📡 Connecting to MongoDB...');
    await mongodb.connectMongoDB();
    console.log('✅ Connected to MongoDB\n');
    
    const created = await testcaseService.createTestCases(
      'story-test-001',
      [
        {
          title: 'Test case 1: Successful login',
          preconditions: 'User is on login page',
          steps: [
            { number: 1, action: 'Enter valid credentials', expectedResult: 'Credentials accepted' },
            { number: 2, action: 'Click login button', expectedResult: 'Logged in' }
          ],
          testData: { username: 'test@example.com', password: 'TestPassword123!' },
          expectedResult: 'User is redirected to dashboard',
          scenarioType: 'POSITIVE',
          acceptanceCriteriaMapping: [0]
        },
        {
          title: 'Test case 2: Invalid password',
          preconditions: 'User is on login page',
          steps: [
            { number: 1, action: 'Enter valid username and invalid password', expectedResult: 'Input accepted' },
            { number: 2, action: 'Click login button', expectedResult: 'Error shown' }
          ],
          testData: { username: 'test@example.com', password: 'wrong' },
          expectedResult: 'Error message displayed',
          scenarioType: 'NEGATIVE',
          acceptanceCriteriaMapping: [0]
        }
      ],
      [85, 78]
    );

    console.log('✅ SUCCESS! Created', created.length, 'test cases');
    console.log('📊 Test cases stored in MongoDB:');
    created.forEach((tc, idx) => {
      console.log(`  ${idx + 1}. ${tc.title} (ID: ${tc.id})`);
    });
    
    // Disconnect and exit
    await mongodb.disconnectMongoDB();
    console.log('\n✅ Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ FAILED:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
})();
