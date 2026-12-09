import { createApp } from "./app";
import { createContainer } from "./composition/container";

const container = createContainer();
const app = createApp(container);

const server = app.listen(container.env.PORT, () => {
  console.log(`[ResQ API] berjalan di http://localhost:${container.env.PORT}`);
});

async function shutdown(signal: string) {
  console.log(`[ResQ API] menerima ${signal}, menutup koneksi...`);
  server.close(async () => {
    await container.prismaClient.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
