/**
 * AI Avatar Generation API Route
 * Uses Gemini Imagen 3 to generate a cartoon-style avatar from uploaded photo
 */

import { NextRequest, NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export async function POST(request: NextRequest) {
    try {
        const { photoUrl, userId } = await request.json();

        if (!userId) {
            return NextResponse.json({ error: 'userId is required' }, { status: 400 });
        }

        // If we have Gemini API key and a photo, use Imagen 3 for generation
        if (GEMINI_API_KEY && photoUrl) {
            try {
                // Use Gemini Imagen 3 model for high-quality cartoon avatar
                const prompt = `Create a stylized cartoon avatar portrait. The avatar should have:
- A friendly, colorful cartoon/illustration style (like Pixar or Disney characters)
- Preserved facial features from the reference (approximate the face shape, hair style/color)
- Soft, appealing pastel colors
- A whimsical travel-themed background with subtle elements like clouds, mountains, or beach waves
- Professional quality, suitable for a profile picture
- Size: 512x512 pixels
- Style: Modern digital illustration

Make it fun and family-friendly!`;

                // Try Gemini's native image generation (Imagen 3)
                const response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{
                                parts: [
                                    { text: prompt },
                                    // If photoUrl is a data URL, include it as inline data
                                    ...(photoUrl.startsWith('data:') ? [{
                                        inlineData: {
                                            mimeType: photoUrl.split(';')[0].split(':')[1],
                                            data: photoUrl.split(',')[1]
                                        }
                                    }] : [])
                                ]
                            }],
                            generationConfig: {
                                temperature: 0.8,
                                maxOutputTokens: 8192,
                                responseModalities: ["image", "text"]
                            }
                        })
                    }
                );

                if (response.ok) {
                    const data = await response.json();

                    // Check if we got an image back
                    const parts = data.candidates?.[0]?.content?.parts || [];
                    const imagePart = parts.find((p: any) => p.inlineData?.mimeType?.startsWith('image/'));

                    if (imagePart?.inlineData) {
                        // Return the generated image as a data URL
                        const avatarUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
                        return NextResponse.json({
                            avatarUrl,
                            source: 'gemini-imagen',
                            quality: 'high'
                        });
                    }

                    // If Gemini returned text instead (description), use DiceBear with that seed
                    const textPart = parts.find((p: any) => p.text);
                    if (textPart?.text) {
                        const seed = textPart.text.slice(0, 50).replace(/[^a-zA-Z0-9]/g, '');
                        const avatarUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}&size=512&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
                        return NextResponse.json({
                            avatarUrl,
                            source: 'dicebear-gemini',
                            quality: 'medium'
                        });
                    }
                }
            } catch (error) {
                console.error('Gemini avatar generation error:', error);
                // Fall through to fallback
            }
        }

        // Fallback: Use DiceBear with unique seed (better quality than robohash)
        const seed = `${userId}_${Date.now()}`;
        const styles = ['adventurer', 'big-ears', 'bottts', 'lorelei', 'notionists'];
        const style = styles[Math.floor(Math.random() * styles.length)];
        const avatarUrl = `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}&size=512&backgroundColor=b6e3f4,c0aede,d1d4f9`;

        return NextResponse.json({
            avatarUrl,
            source: 'dicebear',
            quality: 'medium',
            style
        });

    } catch (error) {
        console.error('Avatar generation error:', error);
        // Ultimate fallback with larger size
        return NextResponse.json({
            avatarUrl: `https://api.dicebear.com/9.x/adventurer/svg?seed=fallback&size=512`,
            source: 'fallback',
            quality: 'low'
        });
    }
}
