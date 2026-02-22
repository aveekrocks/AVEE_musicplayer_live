import React, { useRef, useEffect, useState, useCallback } from 'react';
import YouTube from 'react-youtube';
import Visualizer from './Visualizer';
import { syncService } from '../services/SyncService';
import { motion, AnimatePresence } from 'framer-motion';

import { getContextualData } from '../utils/contextualData';
import ContextualCard from './ContextualCard';
import AmbientBackground from './AmbientBackground';

const Player = ({ currentTrack, isPlaying, onPlayPause, onNext, onPrev, onAddToPlaylist, isShuffle, onToggleShuffle, repeatMode, onToggleRepeat, settings, volume, isMuted, onVolumeChange, onToggleMute, isRadioActive, onRadioTrackEnd, onRadioSkip, onToggleQueue }) => {
    // --- Refs for Dual Players (YouTube) ---
    const playerRefA = useRef(null);
    const playerRefB = useRef(null);
    const crossfadeInterval = useRef(null);

    // --- Ref for Local Audio ---
    const audioRef = useRef(null);

    // --- State ---
    const [activePlayer, setActivePlayer] = useState('A'); // 'A' or 'B' (for YouTube)
    const [trackA, setTrackA] = useState(null);
    const [trackB, setTrackB] = useState(null);

    // Contextual Card State
    const [contextualData, setContextualData] = useState(null);
    const [isContextCardVisible, setIsContextCardVisible] = useState(false);

    // Crossfade State
    const [isCrossfading, setIsCrossfading] = useState(false);
    const [fadeVolumeA, setFadeVolumeA] = useState(1);
    const [fadeVolumeB, setFadeVolumeB] = useState(1);

    // Standard Player State
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [bufferedAmount, setBufferedAmount] = useState(0);

    // UI State
    const [isExpanded, setIsExpanded] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [wasPlayingBeforeDrag, setWasPlayingBeforeDrag] = useState(false);
    const [isVolumeVisible, setIsVolumeVisible] = useState(false);

    // Quality
    const [qualityMode, setQualityMode] = useState('auto');
    const [isQualityOpen, setIsQualityOpen] = useState(false);

    // --- Helper: Get Current Active Track ---
    const displayTrack = currentTrack;
    const isLocalTrack = currentTrack?.source === 'local';

    // --- EFFECT: Update Contextual Data ---
    useEffect(() => {
        if (currentTrack) {
            const data = getContextualData(currentTrack);
            setContextualData(data);
            setIsContextCardVisible(false);
        }
    }, [currentTrack]);

    // --- EFFECT: Output Routing & Crossfade Logic ---
    useEffect(() => {
        if (!currentTrack) return;
        const duration = settings?.crossfadeDuration || 0;

        // --- LOCAL FILE HANDLING ---
        if (isLocalTrack) {
            // Stop YouTube players if they are running
            if (playerRefA.current && typeof playerRefA.current.pauseVideo === 'function') playerRefA.current.pauseVideo();
            if (playerRefB.current && typeof playerRefB.current.pauseVideo === 'function') playerRefB.current.pauseVideo();

            // Setup Audio Element
            if (audioRef.current) {
                audioRef.current.src = currentTrack.url;
                if (isPlaying) {
                    audioRef.current.play().catch(e => console.error("Audio Play Error:", e));
                }
            }
            return;
        }

        // --- YOUTUBE HANDLING (Existing Logic) ---
        // Pause audio player if running
        if (audioRef.current) {
            audioRef.current.pause();
        }

        if (!trackA && !trackB) {
            setTrackA(currentTrack);
            setActivePlayer('A');
            setFadeVolumeA(1);
            setFadeVolumeB(0);
            return;
        }

        const currentActiveTrack = activePlayer === 'A' ? trackA : trackB;
        // Allow re-loading if forceRestart changes or IDs differ
        if (currentActiveTrack && currentActiveTrack.id === currentTrack.id && currentActiveTrack.forceRestart === currentTrack.forceRestart) return;

        if (duration > 0 && isPlaying) {
            const nextPlayer = activePlayer === 'A' ? 'B' : 'A';
            const nextSetTrack = activePlayer === 'A' ? setTrackB : setTrackA;
            nextSetTrack(currentTrack);
            setIsCrossfading(true);

            const fadeTime = duration * 1000;
            const startTime = Date.now();

            if (crossfadeInterval.current) clearInterval(crossfadeInterval.current);
            const nextRef = nextPlayer === 'A' ? playerRefA : playerRefB;
            if (nextRef.current) { nextRef.current.seekTo(0); nextRef.current.playVideo(); }

            crossfadeInterval.current = setInterval(() => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / fadeTime, 1);
                if (activePlayer === 'A') { setFadeVolumeA(1 - progress); setFadeVolumeB(progress); }
                else { setFadeVolumeB(1 - progress); setFadeVolumeA(progress); }

                if (progress >= 1) {
                    clearInterval(crossfadeInterval.current);
                    setIsCrossfading(false);
                    const oldRef = activePlayer === 'A' ? playerRefA : playerRefB;
                    if (oldRef.current) oldRef.current.pauseVideo();
                    setActivePlayer(nextPlayer);
                }
            }, 50);
        } else {
            if (activePlayer === 'A') { setTrackA(currentTrack); setFadeVolumeA(1); setFadeVolumeB(0); }
            else { setTrackB(currentTrack); setFadeVolumeB(1); setFadeVolumeA(0); }
        }
    }, [currentTrack, settings?.crossfadeDuration]);

    // --- EFFECT: Volume Application ---
    const applyVolume = useCallback(() => {
        // Helper for YouTube Volume
        const setYTVolume = (playerRef, track, fadeMult) => {
            if (!playerRef.current || !track) return;
            try {
                if (typeof playerRef.current.setVolume !== 'function') return;
                let effective = volume;
                if (settings?.normalization && track.loudness) {
                    const target = settings.targetLUFS || -14;
                    const gain = target - track.loudness;
                    effective = volume * Math.pow(10, gain / 20);
                    effective = Math.max(0, Math.min(100, effective));
                }
                if (isMuted) effective = 0;
                playerRef.current.setVolume(effective * fadeMult);
            } catch (error) { console.debug('Volume skipped:', error.message); }
        };

        // Helper for HTML5 Audio Volume
        const setAudioVolume = () => {
            if (!audioRef.current) return;
            let effective = volume / 100; // HTML5 Audio is 0.0 - 1.0
            if (isMuted) effective = 0;
            audioRef.current.volume = effective;
        };

        if (isLocalTrack) {
            setAudioVolume();
        } else {
            setYTVolume(playerRefA, trackA, fadeVolumeA);
            setYTVolume(playerRefB, trackB, fadeVolumeB);
        }
    }, [volume, isMuted, settings, trackA, trackB, fadeVolumeA, fadeVolumeB, isLocalTrack]);

    useEffect(() => applyVolume(), [applyVolume]);

    // --- EFFECT: Sync & Playback State ---
    useEffect(() => {
        if (isLocalTrack) {
            if (audioRef.current) {
                if (isPlaying) audioRef.current.play().catch(e => console.warn("Play interrupted", e));
                else audioRef.current.pause();
            }
            // Ensure YouTube is paused
            if (playerRefA.current && typeof playerRefA.current.pauseVideo === 'function') playerRefA.current.pauseVideo();
            if (playerRefB.current && typeof playerRefB.current.pauseVideo === 'function') playerRefB.current.pauseVideo();
            return;
        }

        // YouTube Logic
        const activeRef = activePlayer === 'A' ? playerRefA : playerRefB;
        if (activeRef.current) {
            if (isPlaying && !isCrossfading) activeRef.current.playVideo();
            else if (!isPlaying) {
                if (playerRefA.current) playerRefA.current.pauseVideo();
                if (playerRefB.current) playerRefB.current.pauseVideo();
            }
        }
    }, [isPlaying, activePlayer, isLocalTrack]);

    // --- EFFECT: Progress Updates ---
    useEffect(() => {
        let rafId;
        const updateProgress = () => {
            if (!isDragging) {
                if (isLocalTrack && audioRef.current) {
                    // Local Audio Progress
                    setCurrentTime(audioRef.current.currentTime);
                    setDuration(audioRef.current.duration || 0);
                    // Buffered for Audio element
                    if (audioRef.current.buffered.length > 0) {
                        setBufferedAmount((audioRef.current.buffered.end(audioRef.current.buffered.length - 1) / audioRef.current.duration) * 100);
                    }
                } else {
                    // YouTube Progress
                    const activeRef = activePlayer === 'A' ? playerRefA : playerRefB;
                    if (activeRef.current && typeof activeRef.current.getCurrentTime === 'function') {
                        setCurrentTime(activeRef.current.getCurrentTime());
                        setDuration(activeRef.current.getDuration());
                        setBufferedAmount(activeRef.current.getVideoLoadedFraction() * 100);
                    }
                }
            }
            rafId = requestAnimationFrame(updateProgress);
        };
        rafId = requestAnimationFrame(updateProgress);
        return () => cancelAnimationFrame(rafId);
    }, [activePlayer, isDragging, isLocalTrack]);

    // Sync Service
    useEffect(() => {
        const unsubscribe = syncService.subscribe((data) => {
            if (data.type === 'PLAYBACK') {
                const { track, currentTime: remoteTime } = data.payload;
                if (track && currentTrack && track.id === currentTrack.id) {
                    if (isLocalTrack && audioRef.current) {
                        if (Math.abs(audioRef.current.currentTime - remoteTime) > 2) {
                            audioRef.current.currentTime = remoteTime;
                        }
                    } else {
                        const activeRef = activePlayer === 'A' ? playerRefA : playerRefB;
                        if (activeRef.current && Math.abs(activeRef.current.getCurrentTime() - remoteTime) > 2) {
                            activeRef.current.seekTo(remoteTime, true);
                        }
                    }
                }
            }
        });
        return () => unsubscribe();
    }, [currentTrack, activePlayer, isLocalTrack]);


    // Handlers
    const onPlayerReady = (id, event) => {
        if (id === 'A') playerRefA.current = event.target;
        else playerRefB.current = event.target;
        event.target.setVolume(isMuted ? 0 : volume);
        if (isPlaying && !isCrossfading && !isLocalTrack) event.target.playVideo();
    };

    const handleSeekEnd = (e) => {
        const val = parseFloat(e.target.value);

        if (isLocalTrack && audioRef.current) {
            audioRef.current.currentTime = val;
        } else {
            const ref = activePlayer === 'A' ? playerRefA : playerRefB;
            if (ref.current) ref.current.seekTo(val, true);
        }

        setIsDragging(false);
        // Resume play if needed
        if (wasPlayingBeforeDrag) {
            if (isLocalTrack && audioRef.current) audioRef.current.play();
            else {
                const ref = activePlayer === 'A' ? playerRefA : playerRefB;
                if (ref.current) ref.current.playVideo();
            }
        }
        if (currentTrack) syncService.broadcastPlayback(currentTrack, isPlaying, val);
    };

    const formatTime = (time) => {
        if (!time || isNaN(time)) return "0:00";
        const m = Math.floor(time / 60);
        const s = Math.floor(time % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Audio Element Events
    const handleAudioEnded = () => {
        if (isRadioActive && onRadioTrackEnd) {
            onRadioTrackEnd();
        }
        onNext();
    };

    if (!currentTrack) return <div className="player-placeholder">Select a track to play</div>;
    const opts = { height: '0', width: '0', playerVars: { autoplay: 1, controls: 0, modestbranding: 1, rel: 0 } };

    // --- ANIMATION CONFIG ---
    const springConfig = { type: "spring", stiffness: 300, damping: 30 };

    return (
        <>
            {/* Ambient Background Glow */}
            <AmbientBackground
                isPlaying={isPlaying}
                currentTrack={currentTrack}
                audioRef={audioRef}
            />

            {/* HIDDEN MEDIA PLAYERS */}
            <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
                {/* HTML5 Audio Player */}
                <audio
                    ref={audioRef}
                    onEnded={handleAudioEnded}
                    onError={(e) => console.error("Audio Error", e)}
                />

                {/* YouTube Players */}
                <YouTube videoId={trackA?.id} opts={opts} onReady={(e) => onPlayerReady('A', e)} onStateChange={(e) => {
                    if (e.data === 0 && activePlayer === 'A' && !isLocalTrack) {
                        if (isRadioActive && onRadioTrackEnd) onRadioTrackEnd();
                        onNext();
                    }
                }} />
                <YouTube videoId={trackB?.id} opts={opts} onReady={(e) => onPlayerReady('B', e)} onStateChange={(e) => {
                    if (e.data === 0 && activePlayer === 'B' && !isLocalTrack) {
                        if (isRadioActive && onRadioTrackEnd) onRadioTrackEnd();
                        onNext();
                    }
                }} />
            </div>

            <AnimatePresence>
                {/* FULL SCREEN PLAYER */}
                {isExpanded && (
                    <motion.div
                        className="player-fullscreen"
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={springConfig}
                        drag="y"
                        dragConstraints={{ top: 0, bottom: 0 }}
                        dragElastic={0.2}
                        onDragEnd={(_, info) => { if (info.offset.y > 100) setIsExpanded(false); }}
                    >
                        <div className="fullscreen-header">
                            <button onClick={() => setIsExpanded(false)} className="collapse-btn">↓</button>
                            <span>{isLocalTrack ? 'Local Audio' : 'Now Playing'}</span>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    className="queue-btn-placeholder"
                                    onClick={() => setIsContextCardVisible(!isContextCardVisible)}
                                    title="Track Info"
                                    style={{ opacity: contextualData ? 1 : 0.3 }}
                                >
                                    ℹ️
                                </button>
                                <button className="queue-btn-placeholder" onClick={onToggleQueue}>≣</button>
                            </div>
                        </div>

                        <div className="fullscreen-art">
                            {/* Contextual Card Overlay */}
                            <ContextualCard
                                data={contextualData}
                                isVisible={isContextCardVisible}
                                onClose={() => setIsContextCardVisible(false)}
                            />

                            {currentTrack.image ? (
                                <img src={currentTrack.image} alt={currentTrack.name} />
                            ) : (
                                <div className="no-art-placeholder" style={{
                                    width: '100%', height: '100%', background: '#333',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '4rem', color: '#555'
                                }}>
                                    🎵
                                </div>
                            )}

                            {settings?.visualizerMode === 'immersive' && (
                                <div className="fullscreen-viz-overlay">
                                    <Visualizer mode="immersive" isPlaying={isPlaying} />
                                </div>
                            )}
                        </div>

                        <div className="fullscreen-info">
                            <h2>{currentTrack.name}</h2>
                            <p>{currentTrack.artist}</p>
                            {isLocalTrack && <span className="source-badge">Local File</span>}
                        </div>

                        <div className="fullscreen-progress">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                                <input type="range" min="0" max={duration || 100} value={currentTime}
                                    onMouseDown={() => { setIsDragging(true); setWasPlayingBeforeDrag(isPlaying); }}
                                    onInput={(e) => setCurrentTime(parseFloat(e.target.value))}
                                    onChange={handleSeekEnd}
                                    className="progress-bar"
                                    style={{ background: `linear-gradient(to right, var(--primary) ${(currentTime / (duration || 1)) * 100}%, #444 ${(currentTime / (duration || 1)) * 100}%)`, flex: 1 }}
                                />
                                {/* Volume Control beside Progress */}
                                <button
                                    className="volume-btn"
                                    onClick={() => setIsVolumeVisible(!isVolumeVisible)}
                                    style={{ fontSize: '1.2rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0 8px' }}
                                    title={isVolumeVisible ? 'Hide volume' : 'Show volume'}
                                >
                                    {isMuted || volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊'}
                                </button>
                                {isVolumeVisible && (
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={isMuted ? 0 : volume}
                                        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                                        className="volume-slider"
                                        style={{
                                            background: `linear-gradient(to right, var(--primary) ${isMuted ? 0 : volume}%, #444 ${isMuted ? 0 : volume}%)`,
                                            width: '80px'
                                        }}
                                    />
                                )}
                            </div>
                            <div className="time-display">
                                <span>{formatTime(currentTime)}</span>
                                <span>{formatTime(duration)}</span>
                            </div>
                        </div>

                        <div className="fullscreen-controls">
                            <button className={`control-btn secondary ${isShuffle ? 'active' : ''}`} onClick={onToggleShuffle}>🔀</button>
                            <button className="control-btn main" onClick={onPrev}>⏮</button>
                            <button className={`control-btn play-btn large ${isPlaying ? 'playing' : ''}`} onClick={onPlayPause}>{isPlaying ? '⏸' : '▶'}</button>
                            <button className="control-btn main" onClick={onNext}>⏭</button>
                            <button className={`control-btn secondary ${repeatMode !== 'off' ? 'active' : ''}`} onClick={onToggleRepeat}>{repeatMode === 'one' ? '🔂' : '🔁'}</button>
                        </div>

                        <div className="fullscreen-actions">
                            <button onClick={() => onAddToPlaylist(currentTrack)} className="action-pill">+ Add to Playlist</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MINI PLAYER (Fixed Bottom) */}
            <motion.div
                className="player-minibar"
                onClick={() => setIsExpanded(true)}
                layoutId="player-container"
            >
                <div className="mini-progress-bar" style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}></div>

                <div className="mini-info">
                    {currentTrack.image ? (
                        <img src={currentTrack.image} alt={currentTrack.name} />
                    ) : (
                        <div className="no-art-mini">🎵</div>
                    )}
                    <div>
                        <span className="name">{currentTrack.name}</span>
                        <span className="artist">{currentTrack.artist}</span>
                    </div>
                    {settings?.visualizerMode === 'minimal' && (
                        <div className="mini-viz"><Visualizer mode="minimal" isPlaying={isPlaying} color="var(--primary)" /></div>
                    )}
                </div>

                <div className="mini-controls" onClick={(e) => e.stopPropagation()}>
                    <button className="control-btn small" onClick={onPrev}>⏮</button>
                    <button className={`control-btn play-btn small ${isPlaying ? 'playing' : ''}`} onClick={onPlayPause}>{isPlaying ? '⏸' : '▶'}</button>
                    <button className="control-btn small" onClick={onNext}>⏭</button>
                </div>
            </motion.div>
        </>
    );
};

export default Player;
