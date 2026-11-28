import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { ImageTooLargeError, UnsupportedImageTypeError } from "../http/apiErrors";
import { ImageStorage, MAX_IMAGE_SIZE_IN_BYTES } from "./imageStorage";

function imageFile(contentType: string, sizeInBytes = 16, name = "picture"): File {
    return new File([new Uint8Array(sizeInBytes)], name, { type: contentType });
}

function createStorage(mediaBaseUrl?: string) {
    let nextId = 0;
    return new ImageStorage(env.MEDIA_BUCKET, mediaBaseUrl, () => `id-${++nextId}`);
}

async function storedKeys(): Promise<string[]> {
    const listing = await env.MEDIA_BUCKET.list();
    return listing.objects.map(storedObject => storedObject.key);
}

describe("ImageStorage", () => {
    describe("saveUpload", () => {
        it.each([
            ["image/png", "png"],
            ["image/jpeg", "jpg"],
            ["image/gif", "gif"],
            ["image/webp", "webp"],
        ])("stores a %s file under a new uploads key ending in .%s", async (contentType, extension) => {
            const uploaded = await createStorage().saveUpload(imageFile(contentType));

            expect(uploaded).toEqual({ key: `uploads/id-1.${extension}`, url: `/media/uploads/id-1.${extension}` });
            const stored = await env.MEDIA_BUCKET.head(uploaded.key);
            expect(stored?.httpMetadata?.contentType).toBe(contentType);
        });

        it("gives each upload its own key", async () => {
            const storage = createStorage();

            const first = await storage.saveUpload(imageFile("image/png"));
            const second = await storage.saveUpload(imageFile("image/png"));

            expect(first.key).not.toBe(second.key);
        });

        it.each(["application/pdf", "image/svg+xml", ""])("rejects the type %j and stores nothing", async contentType => {
            await expect(createStorage().saveUpload(imageFile(contentType))).rejects.toThrow(UnsupportedImageTypeError);
            expect(await storedKeys()).toEqual([]);
        });

        it("accepts a file exactly at the size limit", async () => {
            await expect(createStorage().saveUpload(imageFile("image/png", MAX_IMAGE_SIZE_IN_BYTES))).resolves.toBeDefined();
        });

        it("rejects a file over the size limit and stores nothing", async () => {
            const tooLarge = imageFile("image/png", MAX_IMAGE_SIZE_IN_BYTES + 1);

            await expect(createStorage().saveUpload(tooLarge)).rejects.toThrow(ImageTooLargeError);
            expect(await storedKeys()).toEqual([]);
        });

        it("builds URLs from the configured media base URL", async () => {
            const uploaded = await createStorage("https://images.example.com").saveUpload(imageFile("image/png"));

            expect(uploaded.url).toBe("https://images.example.com/uploads/id-1.png");
        });
    });

    describe("listImages", () => {
        it("lists every stored image with its URL, size, and upload time", async () => {
            await env.MEDIA_BUCKET.put("projects/demo/cover.png", new Uint8Array(10));

            const images = await createStorage().listImages();

            expect(images).toEqual([{
                key: "projects/demo/cover.png",
                url: "/media/projects/demo/cover.png",
                sizeInBytes: 10,
                uploadedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
            }]);
        });

        it("returns an empty list for an empty bucket", async () => {
            await expect(createStorage().listImages()).resolves.toEqual([]);
        });
    });

    describe("deleteImage", () => {
        it("removes the image", async () => {
            const storage = createStorage();
            const uploaded = await storage.saveUpload(imageFile("image/png"));

            await storage.deleteImage(uploaded.key);

            expect(await storedKeys()).toEqual([]);
        });

        it("does nothing for a key that does not exist", async () => {
            await expect(createStorage().deleteImage("uploads/missing.png")).resolves.toBeUndefined();
        });
    });

    describe("findImage", () => {
        it("returns the image with its body", async () => {
            const storage = createStorage();
            const uploaded = await storage.saveUpload(imageFile("image/png", 4));

            const found = await storage.findImage(uploaded.key, new Headers());

            expect(found && "body" in found).toBe(true);
        });

        it("returns an object without a body when the browser already has the current version", async () => {
            const storage = createStorage();
            const uploaded = await storage.saveUpload(imageFile("image/png"));
            const current = await env.MEDIA_BUCKET.head(uploaded.key);

            const found = await storage.findImage(uploaded.key, new Headers({ "If-None-Match": current!.httpEtag }));

            expect(found).not.toBeNull();
            expect(found && "body" in found).toBe(false);
        });

        it("returns null for an unknown key", async () => {
            await expect(createStorage().findImage("uploads/missing.png", new Headers())).resolves.toBeNull();
        });
    });
});
