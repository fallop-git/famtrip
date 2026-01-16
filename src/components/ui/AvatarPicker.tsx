"use client";

import { useState, useRef } from "react";
import { Smile, Image as ImageIcon, Sparkles, Upload, Loader2, RefreshCw } from "lucide-react";
import { Button } from "./Button";

interface AvatarPickerProps {
    currentAvatar?: string;
    onAvatarSelect: (url: string) => void;
    userId: string;
}

const EMOJIS = ["😀", "😎", "🤠", "🤖", "👻", "👽", "🐶", "🐱", "🦊", "🦁", "🦄", "🐼", "🌍", "🏖️", "⛺", "🚀"];

export function AvatarPicker({ currentAvatar, onAvatarSelect, userId }: AvatarPickerProps) {
    const [activeTab, setActiveTab] = useState<'emoji' | 'photo' | 'ai'>('emoji');
    const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedPhoto(reader.result as string);
                // Switch to AI tab to suggest next step
                // But typically user might want to crop or see preview first.
                // For now, let's keep them on photo tab or let them switch.
            };
            reader.readAsDataURL(file);
        }
    };

    const generateAiAvatar = async () => {
        if (!uploadedPhoto) return;

        setIsGenerating(true);
        setAiError(null);

        try {
            const res = await fetch('/api/avatar/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ photoUrl: uploadedPhoto, userId })
            });

            if (!res.ok) throw new Error('Generation failed');

            const data = await res.json();
            if (data.avatarUrl) {
                onAvatarSelect(data.avatarUrl);
                // Optional: clear photo after success? Or keep it.
            }
        } catch (error) {
            console.error(error);
            setAiError('Failed to generate avatar. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="w-full space-y-4">
            {/* Tabs */}
            <div className="flex p-1 bg-gray-100 rounded-xl">
                <button
                    onClick={() => setActiveTab('emoji')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all
                        ${activeTab === 'emoji' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Smile size={16} /> Emoji
                </button>
                <button
                    onClick={() => setActiveTab('photo')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all
                        ${activeTab === 'photo' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <ImageIcon size={16} /> Photo
                </button>
                <button
                    onClick={() => setActiveTab('ai')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all
                        ${activeTab === 'ai' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-purple-600'}`}
                >
                    <Sparkles size={16} /> AI Magic
                </button>
            </div>

            {/* Emoji Tab */}
            {activeTab === 'emoji' && (
                <div className="p-4 bg-gray-50 rounded-xl min-h-[200px]">
                    <div className="grid grid-cols-4 gap-4">
                        {EMOJIS.map((emoji) => (
                            <button
                                key={emoji}
                                onClick={() => onAvatarSelect(emoji)}
                                className={`text-3xl hover:scale-110 transition-transform p-3 rounded-xl 
                                    ${currentAvatar === emoji
                                        ? 'bg-coral/20 ring-2 ring-coral'
                                        : 'hover:bg-gray-200'}`}
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Photo Tab */}
            {activeTab === 'photo' && (
                <div className="p-6 bg-gray-50 rounded-xl min-h-[200px] flex flex-col items-center justify-center text-center space-y-4">
                    {uploadedPhoto ? (
                        <div className="relative group">
                            <img
                                src={uploadedPhoto}
                                alt="Uploaded preview"
                                className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-md"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 p-2 bg-gray-900 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <RefreshCw size={14} />
                            </button>
                            <div className="mt-2 text-sm font-medium text-gray-600">Current Photo</div>
                        </div>
                    ) : (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center cursor-pointer hover:bg-gray-300 transition-colors"
                        >
                            <Upload size={32} className="text-gray-400" />
                        </div>
                    )}

                    <div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {uploadedPhoto ? 'Change Photo' : 'Upload Photo'}
                        </Button>
                    </div>

                    {uploadedPhoto && (
                        <div className="text-sm text-gray-500 pt-2 border-t w-full">
                            <p>Want a cartoon version?</p>
                            <Button
                                variant="outline"
                                className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 mt-1 border-none shadow-none"
                                onClick={() => setActiveTab('ai')}
                            >
                                <Sparkles size={14} className="mr-1" />
                                Try AI Magic
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* AI Tab */}
            {activeTab === 'ai' && (
                <div className="p-6 bg-purple-50 rounded-xl min-h-[200px] flex flex-col items-center text-center space-y-4 border border-purple-100">
                    {!uploadedPhoto ? (
                        <div className="py-8">
                            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <ImageIcon size={32} className="text-purple-300" />
                            </div>
                            <h3 className="text-gray-900 font-medium mb-1">Please upload a photo first</h3>
                            <p className="text-sm text-gray-500 mb-4 max-w-[200px] mx-auto">
                                We need a reference photo to create your custom AI avatar.
                            </p>
                            <Button onClick={() => setActiveTab('photo')}>
                                Go to Photo Upload
                            </Button>
                        </div>
                    ) : (
                        <div className="w-full">
                            <h3 className="text-lg font-semibold text-purple-900 mb-2">Transform your photo</h3>
                            <div className="flex justify-center gap-4 mb-6">
                                <div className="text-center">
                                    <img src={uploadedPhoto} alt="Original" className="w-20 h-20 rounded-lg object-cover opacity-50" />
                                    <span className="text-xs text-gray-500 mt-1 block">Original</span>
                                </div>
                                <div className="flex items-center text-purple-400">
                                    <Sparkles size={24} />
                                </div>
                                <div className="text-center">
                                    <div className="w-20 h-20 rounded-lg bg-white border-2 border-dashed border-purple-200 flex items-center justify-center">
                                        <span className="text-2xl">?</span>
                                    </div>
                                    <span className="text-xs text-purple-600 mt-1 block">Result</span>
                                </div>
                            </div>

                            <p className="text-sm text-purple-700 mb-6">
                                Create a fun, cartoon-style avatar based on your photo using Gemini AI.
                            </p>

                            {aiError && (
                                <p className="text-red-500 text-sm mb-4">{aiError}</p>
                            )}

                            <Button
                                onClick={generateAiAvatar}
                                disabled={isGenerating}
                                className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                            >
                                {isGenerating ? (
                                    <>
                                        <Loader2 size={16} className="mr-2 animate-spin" />
                                        Transforming...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={16} className="mr-2" />
                                        Magic Transform
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
