/* Serialize read/merge/write across tabs in a single IndexedDB transaction. */
const database = new Promise((resolve, reject) => {
  const opening = indexedDB.open("signal-stitch", 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore("timeline");
  opening.onsuccess = () => resolve(opening.result);
  opening.onerror = () => reject(opening.error);
});

async function updateTimeline(incoming = []) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      "timeline",
      incoming.length ? "readwrite" : "readonly",
    );
    const table = tx.objectStore("timeline");
    const request = table.get("records");
    let result, failure;
    request.onsuccess = () => {
      try {
        const previous = request.result || [];
        const records = Handoff.merge(previous, incoming);
        result = { records, added: records.length - previous.length };
        if (result.added) table.put(records, "records");
      } catch (e) {
        failure = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(failure || tx.error || new Error("Local storage unavailable."));
  });
}
