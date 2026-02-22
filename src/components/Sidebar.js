import React from 'react';
import PlaylistQueuePanel from './PlaylistQueuePanel';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({
    currentView,
    onViewChange,
    onHomeReset,

    // Queue props
    queue,
    currentTrack,
    onPlayTrack,
    onRemoveFromQueue,
    onReorderQueue,
    onClearQueue,

    // Playlist props
    playlists,
    currentPlaylistId,
    onPlayPlaylist,
    onUnpinPlaylist,

    // UI state
    isPlaying
}) => {
    const { user } = useAuth();
    return (
        <aside className="sidebar">
            <motion.div
                className="logo-container"
                onClick={onHomeReset}
                style={{ padding: '24px', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                animate={isPlaying ? {
                    textShadow: ["0 0 5px rgba(13, 251, 173, 0.2)", "0 0 15px rgba(13, 251, 173, 0.6)", "0 0 5px rgba(13, 251, 173, 0.2)"],
                    scale: [1, 1.02, 1]
                } : {
                    textShadow: "0 0 0px rgba(13, 251, 173, 0)",
                    scale: 1
                }}
                transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
            >
                <div className="logo-icon">
                    <h1 className="brand-text">AVEE</h1>
                </div>
            </motion.div>

            {user?.isPremium && (
                <div style={{ padding: '0 24px 16px', textAlign: 'center' }}>
                    <div className="premium-badge">
                        ✨ Ad-free listening
                    </div>
                </div>
            )}

            <div className="sidebar-content">
                <div className="sidebar-group">
                    <h3>Menu</h3>
                    <nav className="main-nav">
                        <button
                            className={`nav-item ${currentView === 'home' ? 'active' : ''}`}
                            onClick={() => onViewChange('home')}
                        >
                            <span className="icon">🏠</span> Music
                        </button>
                        <button
                            className={`nav-item ${currentView === 'explore' ? 'active' : ''}`}
                            onClick={() => onViewChange('explore')}
                        >
                            <span className="icon">🧭</span> Explore
                        </button>
                        <button
                            className={`nav-item ${currentView === 'weekly' ? 'active' : ''}`}
                            onClick={() => onViewChange('weekly')}
                        >
                            <span className="icon">📅</span> Weekly Mix
                        </button>
                        <button
                            className={`nav-item ${currentView === 'downloads' ? 'active' : ''}`}
                            onClick={() => onViewChange('downloads')}
                        >
                            <span className="icon">⬇️</span> Downloads
                        </button>
                    </nav>
                </div>

                <div className="sidebar-group">
                    <div className="sidebar-section">
                        <nav className="library-nav">
                            <button
                                className={`nav-item secondary ${currentView === 'history' ? 'active' : ''}`}
                                onClick={() => onViewChange('history')}
                            >
                                <span className="icon">⏳</span> History
                            </button>
                            <button
                                className="nav-item secondary"
                                onClick={() => onViewChange('settings')}
                            >
                                <span className="icon">⚙️</span> Settings
                            </button>
                        </nav>

                        <PlaylistQueuePanel
                            queue={queue}
                            currentTrack={currentTrack}
                            onPlayTrack={onPlayTrack}
                            onRemoveFromQueue={onRemoveFromQueue}
                            onReorderQueue={onReorderQueue}
                            onClearQueue={onClearQueue}
                            playlists={playlists}
                            currentPlaylistId={currentPlaylistId}
                            onPlayPlaylist={onPlayPlaylist}
                            onUnpinPlaylist={onUnpinPlaylist}
                            isPlaying={isPlaying}
                        />
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
