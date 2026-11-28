'use client'
import { useId, useState } from 'react';
import { adminApi, ApiRequestError } from '@/lib/apiClient';
import ImageWithFallback from '../../components/ImageWithFallback';
import { TextField } from './FormFields';

/** A path field with an upload button that fills the path with the uploaded image's URL. */
export default function ImageField({ label, value, onChange, error }: { label: string, value: string, onChange: (value: string) => void, error?: string }){
    const uploadInputId = useId();
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string>();

    async function uploadFile(file: File | undefined){
        if (!file)
            return;
        setIsUploading(true);
        setUploadError(undefined);
        try {
            const uploaded = await adminApi.uploadImage(file);
            onChange(uploaded.url);
        } catch (caught) {
            setUploadError(caught instanceof ApiRequestError ? caught.message : "Upload failed.");
        } finally {
            setIsUploading(false);
        }
    }

    return (
        <div className="grid grid-cols-[1fr_auto] gap-3 items-start">
            <div className="flex flex-col gap-2">
                <TextField label={label} value={value} onChange={onChange} error={error ?? uploadError} hint="A path such as /media/uploads/a.png, or upload a file"/>
                <label htmlFor={uploadInputId} className="w-fit cursor-pointer text-xs font-medium text-accent hover:underline">
                    {isUploading ? "Uploading..." : `Upload ${label.toLowerCase()}`}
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
            </div>
            <ImageWithFallback src={value} alt={`${label} preview`} className="h-20 w-28 rounded-lg border border-line object-cover bg-panel"/>
        </div>
    );
}
