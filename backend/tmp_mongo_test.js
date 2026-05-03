require('dotenv').config();
const mongodb = require('./src/rag_pipeline/config/mongodb');
(async () => {
  try {
    await mongodb.connectMongoDB();
    console.log('MONGO_STATE', mongodb.getConnectionStatus());
    await mongodb.disconnectMongoDB();
  } catch (err) {
    console.error('MONGO_ERROR', err.message);
    process.exit(1);
  }
})();
