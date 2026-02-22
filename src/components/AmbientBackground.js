import React, { useRef, useEffect } from 'react';

const AmbientBackground = ({ isPlaying, currentTrack, audioRef }) => {
    const canvasRef = useRef(null);
    const animationRef = useRef(null);
    const analyserRef = useRef(null);
    const dataArrayRef = useRef(null);
    const sourceRef = useRef(null);
    const audioContextRef = useRef(null);

    // Initialize Audio Context for Local Files
    useEffect(() => {
        if (currentTrack?.source === 'local' && audioRef?.current) {
            try {
                if (!audioContextRef.current) {
                    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
                    analyserRef.current = audioContextRef.current.createAnalyser();
                    analyserRef.current.fftSize = 256; // Low resolution is fine for ambient

                    // Create source only once to avoid errors
                    if (!sourceRef.current) {
                        sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
                        sourceRef.current.connect(analyserRef.current);
                        analyserRef.current.connect(audioContextRef.current.destination);
                    }

                    const bufferLength = analyserRef.current.frequencyBinCount;
                    dataArrayRef.current = new Uint8Array(bufferLength);
                }

                if (isPlaying && audioContextRef.current.state === 'suspended') {
                    audioContextRef.current.resume();
                }
            } catch (error) {
                console.warn("Audio Context Error:", error);
            }
        }
    }, [currentTrack, audioRef, isPlaying]);

    // Animation Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        // Simulation State
        let t = 0;

        const render = () => {
            // Handle Resize
            if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
            }

            ctx.clearRect(0, 0, width, height);

            if (!isPlaying) {
                // Fade out or static dim glow when paused
                ctx.fillStyle = 'rgba(0,0,0,0.9)'; // Dark overlay
                // Just clear/draw nothing to show dark background
                return;
            }

            let bassEnergy = 0;

            if (currentTrack?.source === 'local' && analyserRef.current && dataArrayRef.current) {
                // --- REAL AUDIO ANALYSIS ---
                analyserRef.current.getByteFrequencyData(dataArrayRef.current);

                // Average the first few bins (Bass frequencies: ~20-100Hz)
                const bassBins = 4;
                let sum = 0;
                for (let i = 0; i < bassBins; i++) {
                    sum += dataArrayRef.current[i];
                }
                bassEnergy = (sum / bassBins) / 255; // Normalized 0-1
            } else {
                // --- SIMULATION (YouTube/Stream) ---
                t += 0.05;
                // Generate a rhythmic pulse
                const pulse = (Math.sin(t * 2) + 1) / 2; // 0-1 
                const jitter = Math.random() * 0.1;
                bassEnergy = 0.3 + (pulse * 0.4) + jitter;
            }

            // --- DRAW GLOW ---
            // We draw a massive radial gradient that moves slightly

            const centerX = width / 2;
            const centerY = height * 1.2; // Anchored at bottom

            // Dynamic Size
            const radius = width * (0.8 + (bassEnergy * 0.4)); // 0.8x to 1.2x screen width

            const gradient = ctx.createRadialGradient(
                centerX, centerY, 0,
                centerX, centerY, radius
            );

            // Dynamic Opacity based on energy
            const opacity = 0.15 + (bassEnergy * 0.25); // 0.15 to 0.4

            // Primary Color (Hardcoded Neon or Dynamic if passed)
            // Use CSS var if possible, but canvas needs explicit color. 
            // Defaulting to the neon green/teal used in app: 
            // var(--primary) is roughly #0dfbad

            gradient.addColorStop(0, `rgba(13, 251, 173, ${opacity})`);
            gradient.addColorStop(0.5, `rgba(13, 251, 173, ${opacity * 0.3})`);
            gradient.addColorStop(1, `rgba(0, 0, 0, 0)`);

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);

            // Optional: Secondary "Orb" floating
            // ...

            animationRef.current = requestAnimationFrame(render);
        };

        render();

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [isPlaying, currentTrack]);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                zIndex: -1, // Behind everything
                pointerEvents: 'none',
                opacity: 1 // Controlled by canvas draw
            }}
        />
    );
};

export default AmbientBackground;
