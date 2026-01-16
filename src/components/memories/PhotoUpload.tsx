'use client';

import { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PhotoUploadProps {
    onUpload: (file: File) => Promise<void>;
    isUploading?: boolean;
}

export function PhotoUpload({ onUpload, isUploading = false }: PhotoUploadProps) {
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        // Simple client-side validation
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file');
            return;
        }
        // Limit size to 10MB for MVP
        if (file.size > 10 * 1024 * 1024) {
            alert('File size must be less than 10MB');
            return;
        }
        setSelectedFile(file);
    };

    const handleSubmit = async () => {
        if (!selectedFile) return;
        await onUpload(selectedFile);
        setSelectedFile(null);
        if (inputRef.current) inputRef.current.value = '';
    };

    return (
        <div className="w-full">
            {!selectedFile ? (
                <div
                    className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all
                        ${dragActive ? 'border-coral bg-coral/5' : 'border-gray-300 hover:border-gray-400 bg-gray-50'}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleChange}
                    />

                    <div className="flex flex-col items-center gap-3">
                        <div className="p-4 bg-white rounded-full shadow-sm">
                            <Upload className="text-gray-400" size={24} />
                        </div>
                        <div>
                            <p className="font-medium text-gray-700">Click to upload or drag and drop</p>
                            <p className="text-sm text-gray-500 mt-1">SVG, PNG, JPG or GIF (max 10MB)</p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => inputRef.current?.click()}
                            disabled={isUploading}
                        >
                            Select Photo
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="bg-white border rounded-xl p-4 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                            <img
                                src={URL.createObjectURL(selectedFile)}
                                alt="Preview"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <div>
                            <p className="font-medium text-gray-900 truncate max-w-[200px]">{selectedFile.name}</p>
                            <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={isUploading}
                            className="bg-coral text-white hover:bg-coral/90"
                        >
                            {isUploading ? <Loader2 className="animate-spin" size={16} /> : 'Upload'}
                        </Button>
                        <button
                            onClick={() => {
                                setSelectedFile(null);
                                if (inputRef.current) inputRef.current.value = '';
                            }}
                            disabled={isUploading}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
