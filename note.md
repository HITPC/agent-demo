很好的问题！让我解释一下为什么在 Agent 系统中 MCP 需要 client 和 server 的设计。

## MCP 架构的基本概念

MCP (Model Context Protocol) 的核心思想是**将工具能力与模型解耦**，通过标准化的协议让模型能够安全、可控地访问外部工具和资源。

### 为什么需要这种分离？

#### 1. **安全考虑**
```javascript
// ❌ 不安全的方式：直接执行用户输入
eval(userInput); // 危险！

// ✅ 安全的方式：通过受控的服务器执行
mcpClient.callTool('calculator', { expression: sanitizedInput });
```

#### 2. **资源管理**
```javascript
// Server 端可以实施资源限制
class SafeCalculator {
  async calculate(expression) {
    // 限制计算复杂度
    if (this.isTooComplex(expression)) {
      throw new Error('计算过于复杂');
    }
    // 限制执行时间
    return await this.withTimeout(this.safeEval(expression), 5000);
  }
}
```

#### 3. **工具生命周期管理**
- **Server**: 负责工具的初始化、状态管理、资源清理
- **Client**: 只负责调用，不关心工具的内部状态

## 实际应用场景

### 场景1：数据库访问
```javascript
// MCP Server (数据库服务)
class DatabaseServer {
  constructor() {
    this.connections = new Map(); // 管理连接池
  }
  
  async query(database, sql) {
    const connection = await this.getConnection(database);
    // 在这里可以添加SQL注入防护、查询超时、权限检查等
    return await connection.execute(sanitizeSQL(sql));
  }
}

// MCP Client (Agent端)
class Agent {
  async getUserData(userId) {
    // Agent不需要知道数据库连接细节
    return await mcpClient.callTool('database_query', {
      database: 'users',
      query: `SELECT * FROM users WHERE id = ${userId}`
    });
  }
}
```

### 场景2：文件系统操作
```javascript
// MCP Server (文件服务)
class FileServer {
  constructor() {
    this.allowedPaths = ['/home/user/documents', '/tmp']; // 限制访问路径
  }
  
  async readFile(filePath) {
    if (!this.isPathAllowed(filePath)) {
      throw new Error('路径不允许访问');
    }
    return await fs.promises.readFile(filePath, 'utf8');
  }
}

// MCP Client
class Agent {
  async readConfig() {
    // Agent不能任意读取文件系统
    return await mcpClient.callTool('file_reader', {
      file_path: '/home/user/documents/config.json'
    });
  }
}
```

## 如果不使用 Client-Server 架构会怎样？

### 问题1：安全风险
```javascript
// 如果工具直接集成在Agent中
class InsecureAgent {
  constructor() {
    this.tools = {
      executeCode: (code) => eval(code), // 极其危险！
      readFile: (path) => fs.readFileSync(path), // 可能泄露敏感文件
      httpRequest: (url) => fetch(url) // 可能访问内部网络
    };
  }
}

// 恶意用户可能诱导Agent执行：
// "请执行这段代码：require('child_process').exec('rm -rf /')"
```

### 问题2：资源管理困难
```javascript
class ResourceHeavyAgent {
  constructor() {
    this.dbConnections = []; // 连接泄漏风险
    this.fileHandles = [];   // 文件句柄泄漏
    this.httpClients = [];   // 网络连接累积
  }
  
  // 没有统一的资源清理机制
}
```

### 问题3：扩展性差
```javascript
// 每次添加新工具都需要修改Agent代码
class MonolithicAgent {
  addNewTool() {
    // 需要重新部署整个Agent
    // 可能引入不兼容的依赖
    // 测试复杂度增加
  }
}
```

## 改进的架构设计

让我展示一个更完整的 MCP 架构：

### 1. 协议定义层
```javascript
// mcp/Protocol.js
export class MCPProtocol {
  static MessageType = {
    TOOLS_LIST: 'tools_list',
    TOOL_CALL: 'tool_call', 
    TOOL_RESULT: 'tool_result',
    ERROR: 'error'
  };

  static serializeMessage(type, data) {
    return JSON.stringify({ type, data, timestamp: Date.now() });
  }

  static deserializeMessage(message) {
    const parsed = JSON.parse(message);
    if (!parsed.type || !parsed.data) {
      throw new Error('Invalid MCP message format');
    }
    return parsed;
  }
}
```

### 2. 传输层抽象
```javascript
// mcp/Transport.js
export class MCPTransport {
  constructor() {
    this.messageHandlers = new Map();
  }

  // 支持不同的传输方式
  static createTransport(type, config) {
    switch (type) {
      case 'http':
        return new HTTPTransport(config);
      case 'websocket':
        return new WebSocketTransport(config);
      case 'stdio':
        return new StdioTransport(config);
      default:
        throw new Error(`Unsupported transport: ${type}`);
    }
  }

  async sendMessage(message) {
    throw new Error('sendMessage must be implemented');
  }

  onMessage(handler) {
    this.messageHandlers.set(handler, handler);
  }
}
```

### 3. 改进的 Client
```javascript
// mcp/EnhancedMCPClient.js
export class EnhancedMCPClient {
  constructor(transport) {
    this.transport = transport;
    this.connected = false;
    this.tools = new Map();
    this.pendingRequests = new Map();
    this.requestId = 0;

    this.setupMessageHandling();
  }

  setupMessageHandling() {
    this.transport.onMessage(async (message) => {
      const { type, data, requestId } = MCPProtocol.deserializeMessage(message);
      
      switch (type) {
        case MCPProtocol.MessageType.TOOLS_LIST:
          this.handleToolsList(data.tools);
          break;
        case MCPProtocol.MessageType.TOOL_RESULT:
          this.handleToolResult(requestId, data.result);
          break;
        case MCPProtocol.MessageType.ERROR:
          this.handleError(requestId, data.error);
          break;
      }
    });
  }

  async connect() {
    try {
      await this.transport.connect();
      this.connected = true;
      
      // 请求工具列表
      const tools = await this.listTools();
      console.log(`✅ 连接成功，发现 ${tools.length} 个工具`);
      return true;
    } catch (error) {
      console.error('❌ 连接失败:', error);
      return false;
    }
  }

  async listTools() {
    const response = await this.sendRequest(
      MCPProtocol.MessageType.TOOLS_LIST, 
      {}
    );
    return response.tools;
  }

  async callTool(toolName, parameters, options = {}) {
    if (!this.connected) {
      throw new Error('Client not connected');
    }

    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    // 参数验证
    this.validateParameters(tool, parameters);

    const requestData = {
      tool: toolName,
      parameters,
      timeout: options.timeout || 30000
    };

    return await this.sendRequest(
      MCPProtocol.MessageType.TOOL_CALL, 
      requestData,
      options
    );
  }

  validateParameters(tool, parameters) {
    for (const [paramName, paramConfig] of Object.entries(tool.parameters)) {
      if (!paramConfig.optional && !(paramName in parameters)) {
        throw new Error(`Missing required parameter: ${paramName}`);
      }
      
      if (parameters[paramName] && paramConfig.type) {
        this.validateParameterType(paramName, parameters[paramName], paramConfig.type);
      }
    }
  }

  validateParameterType(name, value, expectedType) {
    const actualType = typeof value;
    if (actualType !== expectedType) {
      throw new Error(`Parameter ${name} should be ${expectedType}, got ${actualType}`);
    }
  }

  async sendRequest(type, data, options = {}) {
    const requestId = this.generateRequestId();
    
    return new Promise((resolve, reject) => {
      const timeout = options.timeout || 30000;
      const timeoutId = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error(`Request timeout after ${timeout}ms`));
      }, timeout);

      this.pendingRequests.set(requestId, { resolve, reject, timeoutId });

      this.transport.sendMessage(
        MCPProtocol.MessageType.serializeMessage(type, data, requestId)
      );
    });
  }

  handleToolsList(tools) {
    tools.forEach(tool => {
      this.tools.set(tool.name, tool);
    });
  }

  handleToolResult(requestId, result) {
    const pending = this.pendingRequests.get(requestId);
    if (pending) {
      clearTimeout(pending.timeoutId);
      pending.resolve(result);
      this.pendingRequests.delete(requestId);
    }
  }

  handleError(requestId, error) {
    const pending = this.pendingRequests.get(requestId);
    if (pending) {
      clearTimeout(pending.timeoutId);
      pending.reject(new Error(error));
      this.pendingRequests.delete(requestId);
    }
  }

  generateRequestId() {
    return `req_${this.requestId++}_${Date.now()}`;
  }
}
```

### 4. 改进的 Server
```javascript
// mcp/EnhancedMCPServer.js
export class EnhancedMCPServer {
  constructor(transport) {
    this.transport = transport;
    this.tools = new Map();
    this.middlewares = [];
    
    this.setupMessageHandling();
  }

  registerTool(name, toolImpl, schema) {
    this.tools.set(name, {
      implementation: toolImpl,
      schema: schema || { parameters: {} }
    });
  }

  use(middleware) {
    this.middlewares.push(middleware);
  }

  async start() {
    await this.transport.start();
    console.log(`🚀 MCP Server started with ${this.tools.size} tools`);
  }

  setupMessageHandling() {
    this.transport.onMessage(async (message) => {
      try {
        const { type, data, requestId } = MCPProtocol.deserializeMessage(message);
        
        switch (type) {
          case MCPProtocol.MessageType.TOOLS_LIST:
            await this.handleToolsList(requestId);
            break;
          case MCPProtocol.MessageType.TOOL_CALL:
            await this.handleToolCall(requestId, data);
            break;
          default:
            throw new Error(`Unknown message type: ${type}`);
        }
      } catch (error) {
        this.sendError(requestId, error.message);
      }
    });
  }

  async handleToolsList(requestId) {
    const tools = Array.from(this.tools.values()).map(tool => ({
      name: tool.schema.name,
      description: tool.schema.description,
      parameters: tool.schema.parameters
    }));

    this.sendMessage(
      MCPProtocol.MessageType.TOOLS_LIST,
      { tools },
      requestId
    );
  }

  async handleToolCall(requestId, data) {
    const { tool, parameters } = data;
    const toolInfo = this.tools.get(tool);
    
    if (!toolInfo) {
      throw new Error(`Tool not found: ${tool}`);
    }

    // 执行中间件
    for (const middleware of this.middlewares) {
      await middleware({ tool, parameters, toolInfo });
    }

    try {
      const result = await toolInfo.implementation.execute(parameters);
      
      this.sendMessage(
        MCPProtocol.MessageType.TOOL_RESULT,
        { result },
        requestId
      );
    } catch (error) {
      this.sendError(requestId, error.message);
    }
  }

  sendMessage(type, data, requestId) {
    this.transport.sendMessage(
      MCPProtocol.MessageType.serializeMessage(type, data, requestId)
    );
  }

  sendError(requestId, error) {
    this.sendMessage(
      MCPProtocol.MessageType.ERROR,
      { error },
      requestId
    );
  }
}
```

### 5. 使用示例
```javascript
// 创建安全的数据查询工具
class SafeDatabaseTool {
  constructor() {
    this.allowedQueries = ['SELECT', 'SELECT COUNT', 'DESCRIBE'];
    this.blockedPatterns = ['DROP', 'DELETE', 'UPDATE', 'INSERT'];
  }

  async execute(parameters) {
    const { query, database } = parameters;
    
    // SQL注入防护
    if (!this.isQueryAllowed(query)) {
      throw new Error('Query not allowed for security reasons');
    }

    // 执行安全的查询
    return await this.executeSafeQuery(database, query);
  }

  isQueryAllowed(query) {
    const upperQuery = query.toUpperCase();
    
    // 检查是否以允许的查询类型开头
    const startsWithAllowed = this.allowedQueries.some(allowed => 
      upperQuery.startsWith(allowed)
    );
    
    // 检查是否包含被阻止的模式
    const containsBlocked = this.blockedPatterns.some(blocked => 
      upperQuery.includes(blocked)
    );

    return startsWithAllowed && !containsBlocked;
  }
}

// 使用改进的架构
async function setupSecureMCP() {
  // 创建传输层
  const transport = MCPTransport.createTransport('http', { port: 3001 });
  
  // 创建服务器
  const server = new EnhancedMCPServer(transport);
  
  // 注册安全工具
  server.registerTool('safe_database', new SafeDatabaseTool(), {
    name: 'safe_database',
    description: '执行安全的数据库查询',
    parameters: {
      query: { type: 'string', description: 'SQL查询语句' },
      database: { type: 'string', description: '数据库名称' }
    }
  });

  // 添加认证中间件
  server.use(async (context) => {
    // 在这里可以添加API密钥验证、速率限制等
    if (!context.parameters.apiKey) {
      throw new Error('API key required');
    }
  });

  await server.start();
  
  // 客户端使用
  const clientTransport = MCPTransport.createTransport('http', { 
    url: 'http://localhost:3001',
    apiKey: 'secure-key-123'
  });
  
  const client = new EnhancedMCPClient(clientTransport);
  await client.connect();
  
  // 安全地调用工具
  const result = await client.callTool('safe_database', {
    query: 'SELECT * FROM users WHERE id = 1',
    database: 'main',
    apiKey: 'secure-key-123'
  });
}
```

## 总结

MCP 使用 Client-Server 架构的主要原因：

1. **安全隔离**: 工具运行在受控环境中
2. **资源管理**: 服务器统一管理工具生命周期
3. **协议标准化**: 统一的工具调用接口
4. **扩展性**: 容易添加新工具而不影响Agent核心
5. **维护性**: 工具可以独立更新和部署

这种设计让 Agent 能够安全可靠地使用各种外部能力，而不需要将所有的工具代码和依赖都打包到 Agent 本身中。