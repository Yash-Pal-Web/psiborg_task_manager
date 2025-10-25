const { createClient } = require('redis');

function createRedisClient({ url } = {}) {
  const client = createClient({ url });
  client.on('error', (err) => console.error('Redis error', err));
  return client;
}

module.exports = createRedisClient;
