require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const createRedisClient = require('./config/redis');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const http = require('http');

const app = express();
const server = http.createServer(app);

const swaggerSpec = YAML.load('./openapi/openapi.yaml');

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const taskRoutes = require('./routes/task.routes');

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/tasks', taskRoutes);

// error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB(process.env.MONGO_URI || 'mongodb://localhost:27017/task_manager');
  const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
  const redisClient = createRedisClient({ url: redisUrl });
  await redisClient.connect();
  require('./config/redisClientSingleton').setClient(redisClient);

  const { initSocket } = require('./sockets/socket');
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Swagger UI: http://localhost:${PORT}/docs`);
  });
}

start().catch(err => {
  console.error('Failed to start', err);
  process.exit(1);
});
