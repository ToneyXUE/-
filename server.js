const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for all routes (highly useful for development)
app.use(cors());
app.use(express.json());

// Serve static frontend files from the current directory
app.use(express.static(path.join(__dirname, './')));

// Health check endpoint for Tampermonkey connection tests
app.all('/api/ping', (req, res) => {
  res.json({ status: "ok" });
});

// Proxy endpoint for DashScope Qwen API
app.post('/api/qwen', async (req, res) => {
  const { apiKey, model, messages, apiEndpoint } = req.body;

  if (!apiKey) {
    return res.status(400).json({ error: { message: "API Key is required" } });
  }

  const baseUrl = apiEndpoint || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
  const targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`;

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'qwen-plus',
        messages: messages,
        temperature: 0.7
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Alibaba API returned error:", data);
      return res.status(response.status).json(data);
    }

    res.json(data);
  } catch (error) {
    console.error("Proxy server error:", error);
    res.status(500).json({ 
      error: { 
        message: "Internal proxy server error or network issue connecting to Alibaba DashScope.", 
        details: error.message 
      } 
    });
  }
});

// Explicitly serve index.html for root path
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`=============================================================`);
  console.log(`   反完爆 (Anti-Cyberbullying AI) local dev server running!`);
  console.log(`   Open: http://localhost:${PORT}`);
  console.log(`=============================================================`);
});
