import React, { useState, useEffect } from 'react';
import { weeklyPlaylistService } from '../services/WeeklyPlaylistService';

const WeeklyArchive = ({ userId, onPlayTrack, onAddToPlaylist, onBack }) => {
    const [archivedPlaylists, setArchivedPlaylists] = useState([]);
    const [expandedWeek, setExpandedWeek] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadArchivedPlaylists();
    }, [userId]);

    const loadArchivedPlaylists = () => {
        setLoading(true);
        try {
            const archived = weeklyPlaylistService.getPastPlaylists(userId);
            setArchivedPlaylists(archived);
        } catch (err) {
            console.error('Failed to load archived playlists:', err);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (weekId) => {
        setExpandedWeek(expandedWeek === weekId ? null : weekId);
    };

    if (loading) {
        return (
            <section className="weekly-archive-view">
                <div className="view-header">
                    <button className="back-btn" onClick={onBack}>← Back</button>
                    <h1>Weekly Playlist Archive</h1>
                </div>
                <p className="loading-text">Loading archive...</p>
            </section>
        );
    }

    return (
        <section className="weekly-archive-view">
            {/* Header */}
            <div className="archive-header">
                <button className="back-btn" onClick={onBack}>← Back to Current Week</button>
                <div className="header-info">
                    <h1>Weekly Playlist Archive</h1>
                    <p className="subtext">{archivedPlaylists.length} previous weeks available for replay</p>
                </div>
            </div>

            {/* Archive List */}
            {archivedPlaylists.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-icon">📂</span>
                    <h3>No archived playlists yet</h3>
                    <p>Previous weekly playlists will appear here after the week ends.</p>
                </div>
            ) : (
                <div className="archive-list">
                    {archivedPlaylists.map((playlist, index) => {
                        const weekDisplay = weeklyPlaylistService.formatWeekDisplay(playlist.weekId);
                        const isExpanded = expandedWeek === playlist.weekId;

                        return (
                            <div key={playlist.weekId} className={`archive-card ${isExpanded ? 'expanded' : ''}`}>
                                {/* Card Header */}
                                <div className="archive-card-header" onClick={() => toggleExpand(playlist.weekId)}>
                                    <div className="archive-card-info">
                                        <div className="archive-week-title">
                                            <h3>{weekDisplay}</h3>
                                            {playlist.locked && <span className="locked-indicator">🔒 Locked</span>}
                                        </div>
                                        <p className="archive-meta">
                                            {playlist.tracks.length} tracks • Generated {new Date(playlist.generatedAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="archive-card-actions">
                                        <button
                                            className="play-week-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onPlayTrack(playlist.tracks[0], playlist.tracks);
                                            }}
                                        >
                                            ▶ Play All
                                        </button>
                                        <button className="expand-btn">
                                            {isExpanded ? '▲' : '▼'}
                                        </button>
                                    </div>
                                </div>

                                {/* Expanded Track List */}
                                {isExpanded && (
                                    <div className="archive-track-list">
                                        {playlist.tracks.slice(0, 5).map((track, idx) => (
                                            <div
                                                key={idx}
                                                className="archive-track-preview"
                                                onClick={() => onPlayTrack(track, playlist.tracks)}
                                            >
                                                <div className="track-preview-thumbnail">
                                                    {track.image ? (
                                                        <img src={track.image} alt={track.name} />
                                                    ) : (
                                                        <div className="no-image">🎵</div>
                                                    )}
                                                </div>
                                                <div className="track-preview-info">
                                                    <div className="track-preview-name">{track.name}</div>
                                                    <div className="track-preview-artist">{track.artist}</div>
                                                </div>
                                                <button
                                                    className="track-preview-add"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAddToPlaylist(track);
                                                    }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                        ))}

                                        {/* Show all tracks button */}
                                        {playlist.tracks.length > 5 && (
                                            <div className="archive-track-list-all">
                                                {playlist.tracks.slice(5).map((track, idx) => (
                                                    <div
                                                        key={idx + 5}
                                                        className="archive-track-preview"
                                                        onClick={() => onPlayTrack(track, playlist.tracks)}
                                                    >
                                                        <div className="track-preview-thumbnail">
                                                            {track.image ? (
                                                                <img src={track.image} alt={track.name} />
                                                            ) : (
                                                                <div className="no-image">🎵</div>
                                                            )}
                                                        </div>
                                                        <div className="track-preview-info">
                                                            <div className="track-preview-name">{track.name}</div>
                                                            <div className="track-preview-artist">{track.artist}</div>
                                                        </div>
                                                        <button
                                                            className="track-preview-add"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onAddToPlaylist(track);
                                                            }}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default WeeklyArchive;
