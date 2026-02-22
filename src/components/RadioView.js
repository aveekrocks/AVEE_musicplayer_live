import React, { useState, useEffect } from 'react';
import { radioService } from '../services/RadioService';

const RadioView = ({
    radioState,
    onPlayTrack,
    onAddToPlaylist,
    onExitRadio,
    onSkipTrack
}) => {
    const [showHistory, setShowHistory] = useState(false);

    if (!radioState || !radioState.active) {
        return (
            <section className="radio-view">
                <div className="empty-state">
                    <span className="empty-icon">📻</span>
                    <h3>No active radio session</h3>
                    <p>Start a radio from any track or artist to begin</p>
                </div>
            </section>
        );
    }

    const { seed, queue, history } = radioState;
    const seedDisplay = seed.type === 'track'
        ? `${seed.data.name} by ${seed.data.artist}`
        : seed.data.name;

    const getSimilarityColor = (score) => {
        if (score >= 0.8) return '#0dfbad'; // High - neon green
        if (score >= 0.6) return '#f5c842'; // Medium - yellow
        return '#ff6b6b'; // Low - red
    };

    const getSimilarityLabel = (score) => {
        if (score >= 0.8) return 'Excellent Match';
        if (score >= 0.6) return 'Good Match';
        return 'Fair Match';
    };

    return (
        <section className="radio-view">
            {/* Radio Header */}
            <div className="radio-header">
                <div className="radio-hero">
                    <div className="radio-icon">📻</div>
                    <div className="radio-info">
                        <span className="radio-badge">Radio Mode</span>
                        <h1>Radio: {seedDisplay}</h1>
                        <p className="radio-meta">
                            {seed.type === 'track' ? 'Song' : 'Artist'} Radio • {queue.length} upcoming tracks
                        </p>
                    </div>
                </div>

                <div className="radio-actions">
                    <button className="exit-radio-btn" onClick={onExitRadio}>
                        ✕ Exit Radio
                    </button>
                    {history.length > 0 && (
                        <button
                            className="toggle-history-btn"
                            onClick={() => setShowHistory(!showHistory)}
                        >
                            {showHistory ? '📻 Queue' : '⏰ History'}
                        </button>
                    )}
                </div>
            </div>

            {/* Queue or History Display */}
            {!showHistory ? (
                <div className="radio-queue">
                    <h3 className="section-title">Up Next</h3>
                    {queue.length === 0 ? (
                        <div className="loading-state">
                            <div className="spinner"></div>
                            <p>Finding similar tracks...</p>
                        </div>
                    ) : (
                        <div className="radio-track-list">
                            {queue.map((track, index) => (
                                <div
                                    key={index}
                                    className="radio-track-row"
                                    onClick={() => onPlayTrack(track, queue)}
                                >
                                    <div className="track-position">{index + 1}</div>

                                    <div className="track-thumbnail">
                                        {track.image ? (
                                            <img src={track.image} alt={track.name} />
                                        ) : (
                                            <div className="no-image">🎵</div>
                                        )}
                                    </div>

                                    <div className="track-details">
                                        <div className="track-name">
                                            {track.name}
                                            {track.badge && (
                                                <span className={`radio-track-badge badge-${track.badge}`}>
                                                    {track.badge === 'hot' && '🔥'}
                                                    {track.badge === 'rising' && '📈'}
                                                    {track.badge === 'gem' && '💎'}
                                                    {track.badge.toUpperCase()}
                                                </span>
                                            )}
                                        </div>
                                        <div className="track-artist">{track.artist}</div>
                                    </div>

                                    <div className="similarity-indicator">
                                        <div
                                            className="similarity-bar"
                                            style={{
                                                width: `${(track.similarityScore || 0.5) * 100}%`,
                                                backgroundColor: getSimilarityColor(track.similarityScore || 0.5)
                                            }}
                                        ></div>
                                        <span
                                            className="similarity-score"
                                            style={{ color: getSimilarityColor(track.similarityScore || 0.5) }}
                                        >
                                            {Math.round((track.similarityScore || 0.5) * 100)}%
                                        </span>
                                    </div>

                                    {track.reason && (
                                        <div className="track-reason" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>
                                            {track.reason}
                                        </div>
                                    )}
                                    <div className="track-genre">{track.genre}</div>

                                    <div className="track-actions">
                                        <button
                                            className="track-action-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onPlayTrack(track, queue);
                                            }}
                                            title="Play"
                                        >
                                            ▶
                                        </button>
                                        <button
                                            className="track-action-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onAddToPlaylist(track);
                                            }}
                                            title="Add to Playlist"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="radio-history">
                    <h3 className="section-title">Recently Played</h3>
                    {history.length === 0 ? (
                        <div className="empty-state-small">
                            <p>No tracks played yet in this session</p>
                        </div>
                    ) : (
                        <div className="radio-track-list">
                            {history.slice(0, 20).map((track, index) => (
                                <div
                                    key={index}
                                    className="radio-track-row history-row"
                                    onClick={() => onPlayTrack(track, history)}
                                >
                                    <div className="track-thumbnail">
                                        {track.image ? (
                                            <img src={track.image} alt={track.name} />
                                        ) : (
                                            <div className="no-image">🎵</div>
                                        )}
                                    </div>

                                    <div className="track-details">
                                        <div className="track-name">{track.name}</div>
                                        <div className="track-artist">{track.artist}</div>
                                    </div>

                                    <button
                                        className="replay-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onPlayTrack(track, history);
                                        }}
                                    >
                                        ↻ Replay
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Radio Info Footer */}
            <div className="radio-footer">
                <div className="radio-tip">
                    💡 <strong>Tip:</strong> Skip tracks you don't like to improve future recommendations
                </div>
            </div>
        </section>
    );
};

export default RadioView;
