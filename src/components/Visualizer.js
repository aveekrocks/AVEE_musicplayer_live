import React, { useRef, useEffect } from 'react';

const Visualizer = ({ mode = 'minimal', isPlaying = false, color = '#ff0055' }) => {
    const canvasRef = useRef(null);
    const animationRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let width = canvas.width;
        let height = canvas.height;

        // Simulation State
        let t = 0;
        const bars = mode === 'minimal' ? 8 : 64;

        const render = () => {
            // Resize handling (basic)
            if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
                width = canvas.width = canvas.clientWidth;
                height = canvas.height = canvas.clientHeight;
            }

            ctx.clearRect(0, 0, width, height);

            if (!isPlaying) {
                // Flat line when paused
                ctx.beginPath();
                ctx.strokeStyle = '#444';
                ctx.moveTo(0, height / 2);
                ctx.lineTo(width, height / 2);
                ctx.stroke();
                return;
            }

            t += 0.15; // Time step

            // --- Rendering Logic ---

            if (mode === 'immersive') {
                const barWidth = width / bars;

                for (let i = 0; i < bars; i++) {
                    // Simulate Frequency Data using noise-like math
                    // Mix of sine waves at different frequencies to simulate "music"
                    // Low freq (Bass) at low i, High freq at high i

                    const normalizedIndex = i / bars;

                    // Bass Pulse (Center/Low)
                    const bass = Math.sin(t * 0.5 + normalizedIndex * 5) * Math.sin(t * 0.2);

                    // Mids (Active)
                    const mids = Math.sin(t * 2 + i) * 0.5;

                    // Highs (Jittery)
                    const highs = Math.random() * 0.3 * normalizedIndex;

                    // Combine
                    let magnitude = Math.abs(bass + mids + highs);
                    magnitude = Math.min(1.0, magnitude * 0.8); // Scale

                    const barHeight = magnitude * height;

                    const x = i * barWidth;
                    const y = (height - barHeight) / 2; // Center Vertically

                    // Gradient
                    const gradient = ctx.createLinearGradient(0, height / 2 - 100, 0, height / 2 + 100);
                    gradient.addColorStop(0, '#00d2ff');
                    gradient.addColorStop(1, '#3a7bd5');

                    ctx.fillStyle = gradient;

                    // Draw Rounded Rect (simplified)
                    ctx.fillRect(x + 1, y, barWidth - 2, barHeight);
                }
            }
            else if (mode === 'minimal') {
                // Minimal: Just a few bars next to the track info
                const barWidth = 4;
                const gap = 2;
                const totalWidth = (barWidth + gap) * bars;
                const startX = (width - totalWidth) / 2;

                ctx.fillStyle = color;

                for (let i = 0; i < bars; i++) {
                    // Simpler simulation for minimal
                    const noise = (Math.sin(t * (i + 1) * 0.5) + 1) / 2; // 0-1
                    const h = noise * height;

                    ctx.fillRect(startX + i * (barWidth + gap), height - h, barWidth, h);
                }
            }

            animationRef.current = requestAnimationFrame(render);
        };

        render();

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [mode, isPlaying, color]);

    return (
        <canvas
            ref={canvasRef}
            className={`visualizer-canvas ${mode}`}
            style={{
                width: '100%',
                height: '100%',
                display: 'block'
            }}
        />
    );
};

export default Visualizer;
