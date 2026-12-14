import { createApp } from "./app";
import { createContainer } from "./composition/container";

const container = createContainer();
const app = createApp(container);

const OVERDUE_SWEEP_INTERVAL_MS = 60_000;

const server = app.listen(container.env.PORT, () => {
  console.log(`[ResQ API] berjalan di http://localhost:${container.env.PORT}`);
});

const sweepTimer = setInterval(() => {
  void container.useCases.releaseOverdueUseCase
    .executeSystemSweep()
    .then((res) => {
      if (res.releasedCount > 0) {
        console.log(
          `[ResQ Sweep] Melepas ${res.releasedCount} klaim no-show (${res.releasedClaimNumbers.join(", ")}); restock ${res.restockedPorsi} porsi setara.`,
        );
      }
    })
    .catch((err) => console.error("[ResQ Sweep] Gagal melepaskan klaim kedaluwarsa:", err));
}, OVERDUE_SWEEP_INTERVAL_MS);

async function shutdown(signal: string) {
  console.log(`[ResQ API] menerima ${signal}, menutup koneksi...`);
  clearInterval(sweepTimer);
  server.close(async () => {
    await container.prismaClient.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
