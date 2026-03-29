/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, Sparkles, Loader2, Volume2, Wand2, ScrollText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PCMRecorder, PCMPlayer } from './lib/audioUtils';

const SYSTEM_INSTRUCTION = `You are the Hogwarts Sorting Hat. you talk like dhaka people, banglish. you are talking to a 10-15 year old. ask their name, be friendly. figure out who they are and who they wants to be, the aspirations and values.`;

export default function App() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState<{ role: 'user' | 'hat'; text: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<any>(null);
  const recorderRef = useRef<PCMRecorder | null>(null);
  const playerRef = useRef<PCMPlayer | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const connect = async () => {
    try {
      setIsConnecting(true);
      setError(null);
      setTranscript([]);

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      playerRef.current = new PCMPlayer();
      recorderRef.current = new PCMRecorder();

      const sessionPromise = ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsConnecting(false);
            
            recorderRef.current?.start((base64Data) => {
              sessionPromise.then((session) => {
                session.sendRealtimeInput({
                  audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' },
                });
              });
            });
          },
          onmessage: (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              playerRef.current?.play(base64Audio);
            }

            if (message.serverContent?.interrupted) {
              playerRef.current?.stop();
            }

            const modelText = message.serverContent?.modelTurn?.parts[0]?.text;
            if (modelText) {
              setTranscript((prev) => [...prev, { role: 'hat', text: modelText }]);
            }
          },
          onclose: () => {
            disconnect();
          },
          onerror: (err) => {
            console.error('Live API Error:', err);
            setError('Connection lost. Please try again.');
            disconnect();
          },
        },
      });

      sessionRef.current = await sessionPromise;

    } catch (err: any) {
      console.error('Failed to connect:', err);
      setError(err.message || 'Failed to connect to the Sorting Hat.');
      setIsConnecting(false);
      disconnect();
    }
  };

  const disconnect = () => {
    recorderRef.current?.stop();
    playerRef.current?.stop();
    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {}
      sessionRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-100 font-body flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Hogwarts House Colors Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30 mix-blend-screen">
        <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-red-900/40 rounded-full blur-[120px]" />
        <div className="absolute top-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-green-900/40 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-blue-900/40 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-yellow-600/40 rounded-full blur-[120px]" />
      </div>

      {/* Floating Stars/Sparks */}
      <div className="absolute inset-0 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 animate-pulse" />

      <div className="max-w-3xl w-full z-10 flex flex-col items-center gap-10">
        
        <div className="text-center space-y-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="flex justify-center mb-4"
          >
            <Wand2 className="w-12 h-12 text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-display font-black tracking-widest bg-gradient-to-b from-amber-100 via-amber-300 to-amber-600 text-transparent bg-clip-text drop-shadow-sm uppercase"
          >
            Sorting Hat
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-amber-200/80 font-body italic text-xl md:text-2xl tracking-wide"
          >
            "Step right up, let's find your vibe... no cap."
          </motion.p>
        </div>

        {/* Main Interaction Area */}
        <div className="relative flex items-center justify-center w-72 h-72 my-4">
          <AnimatePresence>
            {isConnected && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute inset-0 rounded-full border-4 border-amber-500/30 animate-[spin_10s_linear_infinite]"
              >
                <div className="absolute top-[-4px] left-1/2 w-3 h-3 bg-amber-400 rounded-full shadow-[0_0_10px_#fbbf24]" />
                <div className="absolute bottom-[-4px] left-1/2 w-3 h-3 bg-amber-400 rounded-full shadow-[0_0_10px_#fbbf24]" />
              </motion.div>
            )}
          </AnimatePresence>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={isConnected ? disconnect : connect}
            disabled={isConnecting}
            className={`relative z-10 w-56 h-56 rounded-full flex flex-col items-center justify-center gap-4 transition-all duration-700 shadow-2xl border-2
              ${isConnected 
                ? 'bg-[#1a1005] border-amber-500 shadow-[0_0_50px_rgba(245,158,11,0.4)]' 
                : 'bg-[#0a0a0a] border-[#3a2a18] hover:border-amber-700 hover:shadow-[0_0_30px_rgba(180,83,9,0.3)]'
              }
            `}
          >
            {isConnecting ? (
              <Loader2 className="w-14 h-14 animate-spin text-amber-500" />
            ) : isConnected ? (
              <>
                <Volume2 className="w-16 h-16 text-amber-400 animate-pulse drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                <span className="text-amber-400 font-display font-bold tracking-widest uppercase text-sm">Listening...</span>
              </>
            ) : (
              <>
                <Mic className="w-16 h-16 text-[#8b6914]" />
                <span className="text-[#8b6914] font-display font-bold tracking-widest uppercase text-sm">Awaken Hat</span>
              </>
            )}
          </motion.button>
        </div>

        {error && (
          <div className="bg-red-950/50 border border-red-900 text-red-300 px-6 py-4 rounded-sm text-lg font-body italic text-center max-w-md">
            {error}
          </div>
        )}

        {/* Parchment Transcript Area */}
        <div className="w-full max-w-2xl h-64 overflow-y-auto parchment rounded-sm p-8 relative">
          <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-20">
            <ScrollText className="w-12 h-12 text-[#5c450a]" />
          </div>
          
          {transcript.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#5c450a] gap-3 relative z-10">
              <p className="text-2xl italic text-center">The parchment is blank...<br/>Speak to reveal your destiny.</p>
            </div>
          ) : (
            <div className="space-y-6 relative z-10">
              {transcript.map((msg, idx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={idx} 
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] px-5 py-3 text-xl leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-[#3a2a18] text-[#f0e6d2] rounded-tl-xl rounded-bl-xl rounded-br-xl font-sans text-base shadow-lg' 
                      : 'text-[#2c1e16] font-semibold italic border-l-4 border-[#8b6914] pl-4'
                  }`}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
