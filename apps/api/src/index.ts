import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { router } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createServer } from 'http';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', router);

// Error handler
app.use(errorHandler);

// Create HTTP server
const server = createServer(app);

// Start server with improved error handling
server.listen(PORT, () => {
  console.log(`🚀 API server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle port conflicts gracefully
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Port ${PORT} is already in use!`);
    console.error(`\n💡 Quick fix - Run one of these:`);
    console.error(`   1. pnpm run clear-ports`);
    console.error(`   2. Get-NetTCPConnection -LocalPort ${PORT} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n`);
    console.error(`   Then restart: pnpm dev\n`);
    // Don't exit immediately - let tsx watch handle restart
    setTimeout(() => process.exit(1), 1000);
  } else {
    console.error('Server error:', err);
    setTimeout(() => process.exit(1), 1000);
  }
});

// Handle server close
server.on('close', () => {
  console.log(`\n🛑 Server on port ${PORT} closed`);
});

export default app;


