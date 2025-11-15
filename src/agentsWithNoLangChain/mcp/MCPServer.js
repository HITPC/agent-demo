// 模拟MCP服务器 - 用于演示
import { createServer } from 'http';

export class MCPServer {
  constructor(port = 3001) {
    this.port = port;
    this.server = null;
  }

  start() {
    this.server = createServer((req, res) => {
      // 设置CORS头
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      if (req.url === '/tools' && req.method === 'GET') {
        this.handleListTools(req, res);
      } else if (req.url === '/tools/call' && req.method === 'POST') {
        this.handleCallTool(req, res);
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Endpoint not found' }));
      }
    });

    this.server.listen(this.port, () => {
      console.log(`🚀 MCP模拟服务器运行在 http://localhost:${this.port}`);
    });
  }

  handleListTools(req, res) {
    const tools = [
      {
        name: 'file_reader',
        description: '读取文件内容',
        parameters: {
          file_path: { type: 'string', description: '文件路径' }
        }
      },
      {
        name: 'web_search', 
        description: '执行网络搜索',
        parameters: {
          query: { type: 'string', description: '搜索查询' }
        }
      }
    ];

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ tools }));
  }

  handleCallTool(req, res) {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        const { tool, parameters } = JSON.parse(body);
        
        // 模拟工具执行
        setTimeout(() => {
          let result;
          switch (tool) {
            case 'file_reader':
              result = `模拟文件内容: ${parameters.file_path}`;
              break;
            case 'web_search':
              result = `模拟搜索结果: "${parameters.query}"`;
              break;
            default:
              result = `未知工具: ${tool}`;
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ result }));
        }, 500);
        
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request' }));
      }
    });
  }

  stop() {
    if (this.server) {
      this.server.close();
      console.log('MCP服务器已停止');
    }
  }
}

// 如果直接运行此文件，启动服务器
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = new MCPServer();
  server.start();
}