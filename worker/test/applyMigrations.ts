import { applyD1Migrations, env } from "cloudflare:test";
import { beforeEach } from "vitest";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

// Every test starts from empty tables and an empty bucket.
beforeEach(async () => {
    await env.DB.batch([
        env.DB.prepare("DELETE FROM timeline_entries"),
        env.DB.prepare("DELETE FROM projects"),
    ]);
    const storedImages = await env.MEDIA_BUCKET.list();
    if (storedImages.objects.length > 0)
        await env.MEDIA_BUCKET.delete(storedImages.objects.map(image => image.key));
});
