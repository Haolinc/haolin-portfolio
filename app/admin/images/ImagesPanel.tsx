'use client'
import { useId, useState } from 'react';
import type { StoredImage } from '@/shared/contentTypes';
import { adminApi, ApiRequestError } from '@/lib/apiClient';
import { useApiResource } from '@/lib/useApiResource';
import ImageWithFallback from '../../components/ImageWithFallback';
import { FormError } from '../components/FormFields';
import { confirmDelete, ListPanelBody, ListPanelHeader } from '../components/ListPanel';

function formatSize(sizeInBytes: number): string {
    if (sizeInBytes < 1024 * 1024)
        return `${Math.max(1, Math.round(sizeInBytes / 1024))} KB`;
    return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function messageFor(error: unknown, fallback: string): string {
    return error instanceof ApiRequestError ? error.message : fallback;
}

export default function ImagesPanel(){
    const images = useApiResource(adminApi.listImages);
    const uploadInputId = useId();
    const [isUploading, setIsUploading] = useState(false);
    const [actionError, setActionError] = useState<string>();
    const [copiedKey, setCopiedKey] = useState<string>();

    async function uploadFile(file: File | undefined){
        if (!file)
            return;
        setIsUploading(true);
        setActionError(undefined);
        try {
            await adminApi.uploadImage(file);
            images.reload();
        } catch (error) {
            setActionError(messageFor(error, "Upload failed."));
        } finally {
            setIsUploading(false);
        }
    }

    async function copyUrl(image: StoredImage){
        try {
            await navigator.clipboard.writeText(image.url);
            setCopiedKey(image.key);
        } catch {
            setActionError("Could not copy. Select the URL and copy it by hand.");
        }
    }

    async function deleteImage(image: StoredImage){
        if (!confirmDelete(image.key))
            return;
        setActionError(undefined);
        try {
            await adminApi.deleteImage(image.key);
            images.reload();
        } catch (error) {
            setActionError(messageFor(error, "Delete failed."));
        }
    }

    return (
        <section className="flex flex-col gap-6">
            <ListPanelHeader title="Images"/>
            <div className="flex items-center gap-3">
                <label htmlFor={uploadInputId} className="button-primary text-sm px-4! py-2! cursor-pointer">
                    {isUploading ? "Uploading..." : "Upload image"}
                </label>
                <input
                    id={uploadInputId}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    className="sr-only"
                    disabled={isUploading}
                    onChange={event => {
                        uploadFile(event.target.files?.[0]);
                        event.target.value = "";
                    }}
                />
                <p className="text-xs text-ink-muted">PNG, JPEG, GIF, or WebP up to 5 MB</p>
            </div>
            <FormError message={actionError}/>
            <ListPanelBody resource={images} emptyMessage="No images yet." onRetry={images.reload}>
                {storedImages => (
                    <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {storedImages.map(image => (
                            <li key={image.key} className="glass-card rounded-xl overflow-hidden flex flex-col">
                                <ImageWithFallback src={image.url} alt={image.key} className="h-32 w-full object-cover bg-panel"/>
                                <div className="p-3 flex flex-col gap-2">
                                    <p className="font-mono text-xs text-ink-soft break-all">{image.url}</p>
                                    <p className="text-xs text-ink-muted">{formatSize(image.sizeInBytes)}</p>
                                    <div className="flex gap-2">
                                        <button type="button" onClick={() => copyUrl(image)} aria-label={`Copy URL of ${image.key}`} className="button-secondary text-xs px-3! py-1.5!">
                                            {copiedKey === image.key ? "Copied" : "Copy URL"}
                                        </button>
                                        <button type="button" onClick={() => deleteImage(image)} aria-label={`Delete ${image.key}`} className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50">
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </ListPanelBody>
        </section>
    );
}
