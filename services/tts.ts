
import { Voice, AppSettings } from '../types';

/**
 * ELEVENLABS API SERVICE
 * Connects to the high-quality text-to-speech API.
 */

export const fetchVoices = async (apiKey?: string): Promise<Voice[]> => {
  // Demo list updated with trending Hindi and high-quality multilingual voices
  // based on the requested library category.
  const demoVoices: Voice[] = [
    { voice_id: 'SGbOfpm28edC83pZ9iGb', name: 'Marcus (Trending - Hindi)', category: 'premade', preview_url: '' },
    { voice_id: '5z9idmO5Zq5X0e5KzU2V', name: 'Kavita (Hindi Narrator)', category: 'premade', preview_url: '' },
    { voice_id: 'Lcf78R8q09H7X3zN0T0O', name: 'Aravind (Hindi Male)', category: 'premade', preview_url: '' },
    { voice_id: '2EiwWnXFAn998YpLp06v', name: 'Preeti (Hindi Female)', category: 'premade', preview_url: '' },
    { voice_id: 'z9fAnlkUCjS9574s6A03', name: 'Aditi (Multilingual)', category: 'premade', preview_url: '' },
    { voice_id: 'pNInz6obpgmqSgXpnMp4', name: 'Adam (Global English)', category: 'premade', preview_url: '' },
    { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Global Soft)', category: 'premade', preview_url: '' },
  ];

  if (!apiKey) {
    return demoVoices;
  }

  try {
    const response = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'Accept': 'application/json',
        'xi-api-key': apiKey
      }
    });
    
    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: { message: "Invalid API Key" } }));
        throw new Error(error.detail?.message || "Invalid API Key or Limit Exceeded");
    }
    
    const data = await response.json();
    const fetchedVoices = data.voices.map((v: any) => ({
      voice_id: v.voice_id,
      name: v.name,
      category: v.category,
      preview_url: v.preview_url
    }));

    // Merge fetched voices with our curated trending Hindi list for easier access
    const combined = [...fetchedVoices];
    demoVoices.forEach(dv => {
      if (!combined.some(cv => cv.voice_id === dv.voice_id)) {
        combined.unshift(dv);
      }
    });

    return combined.slice(0, 30);
  } catch (err) {
    console.warn("Failed to fetch custom voices, using trending demo list:", err);
    return demoVoices;
  }
};

export const generateSpeech = async (text: string, voiceId: string, settings: AppSettings): Promise<Blob> => {
  if (!settings.elevenLabsApiKey) {
    throw new Error("No ElevenLabs API Key provided in settings.");
  }

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': settings.elevenLabsApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: settings.stability,
          similarity_boost: settings.similarity,
          style: 0.0,
          use_speaker_boost: true
        },
      }),
    }
  );

  if (!response.ok) {
    let message = "Narration failed";
    try {
        const errData = await response.json();
        message = errData.detail?.message || message;
    } catch {
        if (response.status === 401) message = "Invalid API Key";
        if (response.status === 429) message = "ElevenLabs quota exceeded";
        if (response.status === 404) message = `Voice ID "${voiceId}" not found. Try a different voice.`;
    }
    throw new Error(message);
  }

  return await response.blob();
};
