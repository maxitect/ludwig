import type { WorkerMessage, WorkerReply } from "./offline-cache";

/** Sends a message to the active service worker and resolves with its answer. Never settles without one, as in dev. */
export async function askWorker(message: WorkerMessage): Promise<WorkerReply> {
  const { active } = await navigator.serviceWorker.ready;
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => resolve(data as WorkerReply);
    active?.postMessage(message, [port2]);
  });
}

export const hasWorkerSupport = () => "serviceWorker" in navigator && "caches" in window;

/** The browser says the player is saving data, or is on a connection too slow to spend. */
export function savesData() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return Boolean(connection?.saveData) || /2g$/.test(connection?.effectiveType ?? "");
}
