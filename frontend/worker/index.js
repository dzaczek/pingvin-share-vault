const SHARE_TARGET_PATH = "/share-target";

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (
    url.origin !== self.location.origin ||
    event.request.method !== "POST" ||
    url.pathname !== SHARE_TARGET_PATH
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const id = crypto.randomUUID();
      const SHARE_TARGET_CACHE = "share-target-" + id;
      let status = id;
      try {
        const formData = await event.request.formData();
        const files = [];
        for (const [, value] of formData.entries()) {
          if (typeof value !== "string") files.push(value);
        }

        if (!files.length) throw new Error("Missing files");
        for (const name of await caches.keys()) {
          if (!name.startsWith("share-target-")) continue;
          const cache = await caches.open(name);
          const [key] = await cache.keys();
          if (
            key &&
            Date.now() -
              Number(new URL(key.url).pathname.split("/").pop().split("-")[0]) >
              600000
          )
            await caches.delete(name);
        }
        const cache = await caches.open(SHARE_TARGET_CACHE);
        const timestamp = Date.now();

        await Promise.all(
          files.map((file, index) =>
            cache.put(
              new Request(`/share-target-files/${timestamp}-${index}`),
              new Response(file, {
                headers: {
                  "Content-Type": file.type || "application/octet-stream",
                  "X-File-Name": encodeURIComponent(file.name),
                  "X-File-Last-Modified": String(file.lastModified),
                  "X-Shared-At": String(timestamp),
                },
              }),
            ),
          ),
        );
      } catch (e) {
        console.error("Failed to store shared files", e);
        await caches.delete(SHARE_TARGET_CACHE).catch(() => {});
        status = "error";
      }

      return Response.redirect(
        new URL(`/upload?shared=${status}`, self.location.origin),
        303,
      );
    })(),
  );
});
