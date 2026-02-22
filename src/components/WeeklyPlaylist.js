import React, { useState, useEffect } from 'react';
import { weeklyPlaylistService } from '../services/WeeklyPlaylistService';
import Skeleton from './Skeleton';

const WeeklyPlaylist = ({ userId, history, onPlayTrack, onAddToPlaylist, onViewArchive }) => {
    const [playlist, setPlaylist] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadCurrentPlaylist();
    }, [userId]);

    const loadCurrentPlaylist = async () => {
        setLoading(true);
        setError(null);
        try {
            const currentPlaylist = await weeklyPlaylistService.getCurrentWeekPlaylist(userId, history);
            setPlaylist(currentPlaylist);
        } catch (err) {
            setError(err.message || 'Failed to load weekly playlist');
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        setError(null);
        try {
            const newPlaylist = await weeklyPlaylistService.refreshCurrentPlaylist(userId, history);
            setPlaylist(newPlaylist);
        } catch (err) {
            setError(err.message || 'Failed to refresh playlist');
        } finally {
            setRefreshing(false);
        }
    };

    if (loading) {
        return (
            <section className="weekly-playlist-view">
                <div className="view-header">
                    <h1>Weekly Mix</h1>
                    <p className="subtext">Loading your personalized playlist...</p>
                </div>
                <Skeleton count={8} />
            </section>
        );
    }

    if (error) {
        return (
            <section className="weekly-playlist-view">
                <div className="view-header">
                    <h1>Weekly Mix</h1>
                </div>
                <div className="error-message">{error}</div>
            </section>
        );
    }

    if (!playlist) {
        return (
            <section className="weekly-playlist-view">
                <div className="view-header">
                    <h1>Weekly Mix</h1>
                    <p className="subtext">No playlist available</p>
                </div>
            </section>
        );
    }

    const weekDisplay = weeklyPlaylistService.formatWeekDisplay(playlist.weekId);
    const generatedDate = new Date(playlist.generatedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });

    return (
        <section className="weekly-playlist-view">
            {/* Header */}
            <div className="weekly-header">
                <div className="weekly-hero">
                    <div className="weekly-icon">📅</div>
                    <div className="weekly-info">
                        <span className="weekly-badge">Your Weekly Mix</span>
                        <h1>{weekDisplay}</h1>
                        <p className="weekly-meta">
                            Generated {generatedDate} • {playlist.tracks.length} tracks
                            {playlist.locked && <span className="locked-badge">🔒 Locked</span>}
                        </p>
                    </div>
                </div>

                <div className="weekly-actions">
                    {!playlist.locked && (
                        <button
                            className="refresh-btn"
                            onClick={handleRefresh}
                            disabled={refreshing}
                        >
                            {refreshing ? '⟳ Refreshing...' : '⟳ Refresh Playlist'}
                        </button>
                    )}
                    <button className="play-all-btn" onClick={() => onPlayTrack(playlist.tracks[0], playlist.tracks)}>
                        ▶ Play All
                    </button>
                    <button className="archive-btn" onClick={onViewArchive}>
                        📂 View Archive
                    </button>
                </div>
            </div>

            {/* Track List */}
            <div className="weekly-track-list">
                {playlist.tracks.map((track, index) => (
                    <div
                        key={index}
                        className="weekly-track-row"
                        onClick={() => onPlayTrack(track, playlist.tracks)}
                    >
                        <div className="track-number">{index + 1}</div>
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
                        <div className="track-reason">
                            {track.addedReason === 'from_history' && '📊 From your history'}
                            {track.addedReason === 'trending' && '🔥 Trending'}
                            {track.addedReason?.startsWith('genre_') && `🎸 ${track.addedReason.split('_')[1]}`}
                            {track.addedReason === 'discovery' && '✨ Discovery'}
                        </div>
                        <div className="track-actions">
                            <button
                                className="track-action-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPlayTrack(track, playlist.tracks);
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

            {/* Empty State */}
            {playlist.tracks.length === 0 && (
                <div className="empty-state">
                    <span className="empty-icon">🎵</span>
                    <h3>No tracks in this week's playlist</h3>
                    <p>Try refreshing to generate new tracks.</p>
                </div>
            )}
        </section>
    );
};

export default WeeklyPlaylist;
