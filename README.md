# Lumina STEM Learning — 修复版

保留原研究管线（backend/main.py、agents、pedagogy、learner_model、fuzzy）、旧版前端、实验脚本及原压缩包中的数据库/实验材料。新版入口仍为 backend/main_v2.py 和 web/src。

## 1. 在 Mac 上运行（建议解压至新文件夹，不覆盖旧项目）

使用 Python 3.11 或与项目兼容的更新版本。原 `.venv` 为 Python 3.9，不支持项目的联合类型注解。修复包不包含虚拟环境、node_modules、旧的 dist 或真实 .env，需重新建立或安装依赖。原数据库随包保留，请勿公开分享。

### 后端：终端 1

进入解压后的项目根目录，然后执行：

```bash
cd backend
/Library/Frameworks/Python.framework/Versions/3.11/bin/python3.11 -m venv .venv311
source .venv311/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

若使用其他方式安装的 Python 3.11，将第一条绝对路径替换为对应解释器。将旧项目 `.env` 中仍需使用的配置安全地迁移至新项目 `.env`（建议重新生成已分享过的密钥），填写 DASHSCOPE_API_KEY、TEACHER_INVITE_CODE 等；不要公开密钥。不要在已有配置上重复执行 cp 命令。

```bash
python -m uvicorn main_v2:app --host 127.0.0.1 --port 8000
```

如果 8000 被占用，先通过 `lsof -nP -iTCP:8000 -sTCP:LISTEN` 确认旧后端并停止它。健康检查：http://127.0.0.1:8000/health 。数据库路径相对于 backend 工作目录。

### 前端：终端 2

进入解压后的项目根目录，执行：

```bash
cd web
npm ci
npm run dev
```

打开 http://127.0.0.1:5173/ 。新版仍使用旧版教师组件，Vite 已配置共享依赖解析与 API 代理。若需要运行旧版前端自身，请另在 frontend 执行 npm ci。

构建生产前端（可选）：在 web 目录执行 `npm run build`，再重启后端，访问 http://127.0.0.1:8000/ 。本包不包含旧的构建产物，必须构建后才能通过后端根路径访问网站。

## 2. 账号

学生可自行注册；教师注册需要 .env 中的 TEACHER_INVITE_CODE。保留了上传文件内的数据库，不会主动重置既有账号和记录。旧数据库的登录会话可能过期，请重新登录。

## 3. 修复及验证

详见 FIX_NOTES.md。当前完成源码修改及语法检查，未完成真实账号、浏览器端到端、大模型 API 或生产构建测试。公网部署前需解决代码执行隔离，当前 Python 子进程不是安全沙箱。仅在本机可信环境中测试。
