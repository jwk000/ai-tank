import { startServer } from './server';

try {
  const server = await startServer({
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()),
  });
  console.log(`联机服务器已启动：http://127.0.0.1:${server.port}`);
  const stop = async () => { await server.close(); process.exit(0); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('联机服务器启动失败：', error);
  process.exitCode = 1;
}
