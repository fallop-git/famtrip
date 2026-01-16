'use client';

import { useState, useEffect } from 'react';
import { Memory } from '@/types/memory';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { storageService } from '@/services/storageService';
import { PhotoUpload } from './PhotoUpload';
import { Download, Share2, Trash2, Maximize2, X } from 'lucide-react';
import { UserProfile } from '@/types/family';

interface MemoryGalleryProps {
    familyMembers: UserProfile[];
}

export function MemoryGallery({ familyMembers }: MemoryGalleryProps) {
    const { user } = useAuth();
    const { activeTrip } = useTrip();
    const [memories, setMemories] = useState<Memory[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<Memory | null>(null);

    useEffect(() => {
        if (!activeTrip?.id) return;

        const q = query(
            collection(db, 'memories'),
            where('tripId', '==', activeTrip.id)
            // Note: Compound query with orderBy requires index, omitting for MVP simplicity or client-side sort
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Memory[];

            // Client-side sort by newest first
            data.sort((a, b) => {
                const getDateMillis = (dateObj: any) => {
                    if (dateObj instanceof Date) return dateObj.getTime();
                    if (dateObj?.toDate && typeof dateObj.toDate === 'function') return dateObj.toDate().getTime();
                    if (typeof dateObj === 'string') return new Date(dateObj).getTime();
                    return 0;
                };

                return getDateMillis(b.createdAt) - getDateMillis(a.createdAt);
            });

            setMemories(data);
        });

        return () => unsubscribe();
    }, [activeTrip?.id]);

    const handleUpload = async (file: File) => {
        if (!activeTrip?.id || !user) return;
        setIsUploading(true);

        try {
            const path = `trip-memories/${activeTrip.id}/${Date.now()}_${file.name}`;
            const url = await storageService.uploadFile(path, file);

            await addDoc(collection(db, 'memories'), {
                tripId: activeTrip.id,
                url,
                type: 'photo',
                uploadedBy: user.uid,
                createdAt: serverTimestamp(),
                caption: ''
            });
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload image. Please try again.');
        } finally {
            setIsUploading(false);
        }
    };

    const getUploaderName = (uid: string) => {
        const member = familyMembers.find(m => m.uid === uid);
        return member?.displayName?.split(' ')[0] || 'Unknown';
    };

    return (
        <div className="space-y-8">
            {/* Upload Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-4 text-gray-900">Add to the Album</h3>
                <PhotoUpload onUpload={handleUpload} isUploading={isUploading} />
            </div>

            {/* Gallery Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {memories.map((memory) => (
                    <div
                        key={memory.id}
                        className="group relative aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all"
                        onClick={() => setSelectedImage(memory)}
                    >
                        <img
                            src={memory.url}
                            alt={memory.caption || 'Trip memory'}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="absolute bottom-2 left-2 text-white text-xs font-medium">
                                Added by {getUploaderName(memory.uploadedBy)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {memories.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                    <p>No memories yet. Be the first to add a photo! 📸</p>
                </div>
            )}

            {/* Lightbox Modal */}
            {selectedImage && (
                <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <button
                        onClick={() => setSelectedImage(null)}
                        className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center">
                        <img
                            src={selectedImage.url}
                            alt="Full size"
                            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                        />
                        <div className="mt-4 flex items-center gap-4 text-white/80">
                            <span className="text-sm">
                                Added by <span className="text-white font-medium">{getUploaderName(selectedImage.uploadedBy)}</span>
                            </span>
                            <a
                                href={selectedImage.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-sm"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <Download size={18} /> Download
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
