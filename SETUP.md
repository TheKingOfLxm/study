# 安装说明

## 当前状态

项目代码已基本完成，但由于 `better-sqlite3` 是原生模块，需要编译才能运行。

## Windows 用户安装步骤

### 方法1：安装 Visual Studio Build Tools（推荐）

1. 下载 [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
2. 安装时选择 "Desktop development with C++"
3. 重新运行 `pnpm install`

### 方法2：使用预编译版本

运行以下命令：
```bash
cd backend
pnpm rebuild better-sqlite3
```

### 方法3：使用 Docker（最简单）

```bash
# 启动 Docker 容器运行后端
docker run -it -v $(pwd)/backend:/app -w /app -p 3000:3000 node:18 bash
pnpm install
pnpm start
```

## 快速启动（如果已安装构建工具）

```bash
# 安装依赖
pnpm install

# 启动后端
cd backend && pnpm start

# 启动前端（新终端）
cd frontend && pnpm dev
```

访问 http://localhost:5173
