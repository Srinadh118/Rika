const mongoose = require('mongoose');
const { mongoUri } = require('./env');
let connectionPromise;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState === 0) connectionPromise = undefined;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
      .then((connection) => {
        console.info('Connected to MongoDB');
        return connection;
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }
  return connectionPromise;
}

mongoose.connection.on('disconnected', () => {
  connectionPromise = undefined;
  console.info('MongoDB disconnected.');
});

module.exports = { connectDatabase };
