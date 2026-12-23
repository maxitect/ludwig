import type { WorkerMessage, WorkerReply } from "./offline-cache";

const ANSWER_TIMEOUT_MS = 120_000;

/** Sends a message to the active service worker and resolves with its answer. Rejects without one: in dev, or once the worker is gone. */
export async function askWorker(message: WorkerMessage): Promise<WorkerReply> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("No answer from the service worker")), ANSWER_TIMEOUT_MS);
  });
  const answer = navigator.serviceWorker.ready.then(({ active }) => new Promise<WorkerReply>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => resolve(data as WorkerReply);
    active?.postMessage(message, [port2]);
  }));
  return Promise.race([answer, timeout]);
}

export const hasWorkerSupport = () => "serviceWorker" in navigator && "caches" in window;

/** The browser says the player is saving data, or is on a connection too slow to spend. */
export function savesData() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return Boolean(connection?.saveData) || /2g$/.test(connection?.effectiveType ?? "");
}
