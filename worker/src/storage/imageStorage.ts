import type { StoredImage, UploadedImage } from "../../../shared/contentTypes";
import { ImageTooLargeError, UnsupportedImageTypeError } from "../http/apiErrors";
import { buildMediaUrl } from "./mediaUrls";

/** Allowed upload types and the file extension each one gets. */
export const ALLOWED_IMAGE_TYPES: Readonly<Record<string, string>> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
};

export const MAX_IMAGE_SIZE_IN_BYTES = 5 * 1024 * 1024;

const UPLOAD_KEY_PREFIX = "uploads/";

export class ImageStorage {
    constructor(
        private readonly bucket: R2Bucket,
        private readonly mediaBaseUrl?: string,
        private readonly createUniqueId: () => string = () => crypto.randomUUID()
    ) {}

    /** Checks type and size, then stores the file under a new key that is never reused. */
    async saveUpload(file: File): Promise<UploadedImage> {
        const extension = extensionForAllowedType(file.type);
        if (file.size > MAX_IMAGE_SIZE_IN_BYTES)
            throw new ImageTooLargeError(MAX_IMAGE_SIZE_IN_BYTES);

        const key = `${UPLOAD_KEY_PREFIX}${this.createUniqueId()}.${extension}`;
        // Pass the File itself: R2 needs to know the length, which a plain stream does not carry.
        await this.bucket.put(key, file, { httpMetadata: { contentType: file.type } });
        return { key, url: buildMediaUrl(key, this.mediaBaseUrl) };
    }

    /** Lists every stored image, newest first. */
    async listImages(): Promise<StoredImage[]> {
        const storedObjects: R2Object[] = [];
        let cursor: string | undefined;
        do {
            const page = await this.bucket.list({ cursor });
            storedObjects.push(...page.objects);
            cursor = page.truncated ? page.cursor : undefined;
        } while (cursor);

        return storedObjects
            .map(storedObject => this.toStoredImage(storedObject))
            .sort((first, second) => second.uploadedAt.localeCompare(first.uploadedAt));
    }

    /** Deleting a key that does not exist is not an error. */
    async deleteImage(key: string): Promise<void> {
        await this.bucket.delete(key);
    }

    /**
     * Reads an image, honoring conditional headers such as If-None-Match.
     * Returns null when the key is unknown, and an object without a body when the browser copy is current.
     */
    async findImage(key: string, conditionalHeaders: Headers): Promise<R2ObjectBody | R2Object | null> {
        return this.bucket.get(key, { onlyIf: conditionalHeaders });
    }

    private toStoredImage(storedObject: R2Object): StoredImage {
        return {
            key: storedObject.key,
            url: buildMediaUrl(storedObject.key, this.mediaBaseUrl),
            sizeInBytes: storedObject.size,
            uploadedAt: storedObject.uploaded.toISOString(),
        };
    }
}

function extensionForAllowedType(contentType: string): string {
    const extension = ALLOWED_IMAGE_TYPES[contentType];
    if (!extension)
        throw new UnsupportedImageTypeError(contentType || "unknown", Object.keys(ALLOWED_IMAGE_TYPES));
    return extension;
}
