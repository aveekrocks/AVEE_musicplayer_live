import React, { useState } from 'react';
import { Reorder } from 'framer-motion';
import '../styles.css';

const PlaylistQueuePanel = ({
    // Queue data
    queue = [],
    currentTrack = null,
    onPlayTrack,
    onRemoveFromQueue,
    onReorderQueue,
    onClearQueue,

    // Playlist data
    playlists = [],
    currentPlaylistId = null,
    onPlayPlaylist,
    onUnpinPlaylist,

    // UI state
    isPlaying = false
}) => {
    const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'queue', 'playlists'

    // Determine if we should show the queue section
    const showQueue = queue.length > 0 && (activeFilter === 'all' || activeFilter === 'queue');
    const showPlaylists = playlists.length > 0 && (activeFilter === 'all' || activeFilter === 'playlists');
    const showQueueEmpty = queue.length === 0 && activeFilter === 'queue';
    const showPlaylistsEmpty = playlists.length === 0 && activeFilter === 'playlists';

    return (
        <div className="playlist-queue-panel">
            {/* Fixed Header */}
            <div className="pqp-header">
                <span className="pqp-header-title">Your Library</span>
                {/* Optional create icon - disabled for now as per spec */}
            </div>

            {/* Quick Actions Filter */}
            <div className="pqp-filters">
                <button
                    className={`pqp-filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('all')}
                >
                    All
                </button>
                <button
                    className={`pqp-filter-btn ${activeFilter === 'queue' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('queue')}
                >
                    Queue
                </button>
                <button
                    className={`pqp-filter-btn ${activeFilter === 'playlists' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('playlists')}
                >
                    Playlists
                </button>
            </div>

            {/* Scrollable Content */}
            <div className="pqp-content">
                {/* Queue Section - Only when music is playing/queued */}
                {showQueue && (
                    <div className="pqp-section pqp-queue-section">
                        <div className="pqp-section-header">
                            <div className="pqp-section-label">Up Next</div>
                            {onClearQueue && (
                                <button
                                    className="pqp-section-action"
                                    onClick={onClearQueue}
                                    title="Clear queue"
                                    aria-label="Clear queue"
                                >
                                    −
                                </button>
                            )}
                        </div>
                        <Reorder.Group
                            axis="y"
                            values={queue}
                            onReorder={onReorderQueue}
                            className="pqp-queue-list"
                        >
                            {queue.map((track) => {
                                const isActive = currentTrack?.id === track.id;
                                return (
                                    <Reorder.Item
                                        key={track.id}
                                        value={track}
                                        className={`pqp-queue-item ${isActive ? 'active' : ''}`}
                                    >
                                        <div
                                            className="pqp-queue-item-content"
                                            onClick={() => onPlayTrack(track)}
                                            title={`${track.name} - ${track.artist}`}
                                        >
                                            {isActive && <div className="pqp-active-indicator" />}
                                            <div className="pqp-queue-info">
                                                <div className="pqp-queue-name">{track.name}</div>
                                                <div className="pqp-queue-artist">{track.artist}</div>
                                            </div>
                                            <button
                                                className="pqp-remove-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onRemoveFromQueue(track.id);
                                                }}
                                                aria-label="Remove from queue"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    </Reorder.Item>
                                );
                            })}
                        </Reorder.Group>
                    </div>
                )}

                {/* Queue Empty State */}
                {showQueueEmpty && (
                    <div className="pqp-empty-state">
                        <div className="pqp-empty-icon">♪</div>
                        <div className="pqp-empty-text">Nothing in queue</div>
                        <div className="pqp-empty-subtext">Songs will appear here when you play them</div>
                    </div>
                )}

                {/* Saved Playlists Section */}
                {showPlaylists && (
                    <div className="pqp-section pqp-playlists-section">
                        {activeFilter === 'all' && <div className="pqp-section-label">Playlists</div>}
                        <div className="pqp-playlist-list">
                            {playlists.map((playlist) => {
                                const isActive = currentPlaylistId === playlist.id;
                                const trackCount = playlist.tracks ? playlist.tracks.length : 0;

                                return (
                                    <div
                                        key={playlist.id}
                                        className={`pqp-playlist-row ${isActive ? 'active' : ''}`}
                                        title={playlist.name}
                                    >
                                        {isActive && <div className="pqp-active-bar" />}
                                        <div
                                            className="pqp-playlist-info"
                                            onClick={() => onPlayPlaylist(playlist)}
                                        >
                                            <div className="pqp-playlist-name">{playlist.name}</div>
                                            <div className="pqp-playlist-count">
                                                {trackCount} {trackCount === 1 ? 'song' : 'songs'}
                                            </div>
                                        </div>
                                        <div className="pqp-playlist-actions">
                                            {isActive && isPlaying && (
                                                <div className="pqp-playing-indicator">♪</div>
                                            )}
                                            {onUnpinPlaylist && (
                                                <button
                                                    className="pqp-unpin-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onUnpinPlaylist(playlist.id);
                                                    }}
                                                    title="Remove from library"
                                                    aria-label="Remove from library"
                                                >
                                                    −
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Playlists Empty State */}
                {showPlaylistsEmpty && (
                    <div className="pqp-empty-state">
                        <div className="pqp-empty-icon">♪</div>
                        <div className="pqp-empty-text">No playlists yet</div>
                        <div className="pqp-empty-subtext">Your saved songs will live here</div>
                    </div>
                )}

                {/* Combined Empty State - when both are empty and filter is 'all' */}
                {activeFilter === 'all' && queue.length === 0 && playlists.length === 0 && (
                    <div className="pqp-empty-state">
                        <div className="pqp-empty-icon">♪</div>
                        <div className="pqp-empty-text">Your library is empty</div>
                        <div className="pqp-empty-subtext">Start playing music to build your collection</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PlaylistQueuePanel;
