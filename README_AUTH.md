# Lumina 登录注册增强补丁
基于 stem-editor-website-fixed.zip 的 web 新版前端。先备份当前代码，将本目录 backend、web 内文件按相对路径覆盖；不会覆盖教师主页、数据库、.env 或科研模块。若本地 App.jsx、api.js 或 styles.css 已改动，先对比合并。

后端：cd backend，source .venv311/bin/activate，python -m pip install -r requirements.txt，停止旧服务后 python -m uvicorn main_v2:app --host 127.0.0.1 --port 8000。
前端：cd web，npm run dev。打开 127.0.0.1:5173。

图形验证码由后端生成 PNG，有效期 180 秒，单次使用，按 IP 限制发放及登录注册提交次数；注册需至少 12 字符并确认密码。旧账户密码不受新注册长度限制。已有无登录凭据的学生档案不允许直接通过注册认领，须管理员核实后处理。旧 frontend 独立登录页及其他直接调用 auth API 的客户端需一并适配 challenge_id、captcha_answer 和注册 confirm_password；当前只支持 web 登录页。

当前没有邮件发送、邮箱归属验证、短信或忘记密码功能。验证码和频率限制为单进程内存实现，重启失效，多 worker 不共享，生产环境需使用共享存储、可信代理配置、HTTPS 和更强的反自动化机制；现有代码执行沙箱等安全问题仍需另行解决。图形验证码不等于邮箱验证。测试仅为语法及 CAPTCHA 单元检查，未进行完整浏览器和数据库账户流程测试。
