const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const apiRoutes = require('./routes/api');

// Initialize configuration
dotenv.config();

const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 8000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('[*] Connected to MongoDB Atlas (Cluster0)'))
  .catch(err => console.error('[!] MongoDB Connection Error:', err));

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', apiRoutes);

// Root endpoint to prevent "Cannot GET /"
app.get('/', (req, res) => {
    res.json({ message: 'SentinelAI Core API online. Please use /api for endpoints.' });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'SentinelAI Node.js Backend is running securely.' });
});

const server = app.listen(PORT, () => {
    console.log(`[*] AI Proctor Backend spun up and listening on port ${PORT}...`);
});

server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error(`[!] ERROR: Port ${PORT} is already in use. Please close the other process running on this port.`);
        process.exit(1);
    } else {
        console.error(e);
    }
});
