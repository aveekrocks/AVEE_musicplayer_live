import React, { useState, useEffect, useRef } from 'react';
import { localMusicService } from '../services/DownloadService';
import '../styles.css';

const DownloadsView = ({
    onViewChange,
    onPlayTrack
}) => {
    const [tracks, setTracks] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const unsubscribe = localMusicService.subscribe((updatedTracks) => {
            setTracks(updatedTracks);
        });
        return unsubscribe;
    }, []);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            localMusicService.importFiles(e.target.files);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            localMusicService.importFiles(e.dataTransfer.files);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleRemove = (trackId) => {
        localMusicService.removeTrack(trackId);
    };

    const handleClearAll = () => {
        if (window.confirm('Clear all local music?')) {
            localMusicService.clearAll();
        }
    };

    const formatSize = (bytes) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    return (
        <div className="downloads-view">
            <div className="downloads-header">
                <h1>Offline Library</h1>
                <p className="downloads-subtitle">Import and play your local music files</p>
            </div>

            {/* Import Zone */}
            <div
                className={`import-zone ${isDragging ? 'dragging' : ''}`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    multiple
                    accept="audio/*"
                    style={{ display: 'none' }}
                />
                <div className="import-icon">📂</div>
                <h3>Import Local Music</h3>
                <p>Drag & drop audio files here or click to browse</p>
                <p className="import-subtext">Supports MP3, WAV, OGG, AAC</p>
            </div>

            {/* Tracks List */}
            {tracks.length > 0 && (
                <div className="downloads-section">
                    <div className="section-header-row">
                        <h3 className="section-title">
                            Imported Tracks <span className="section-count">({tracks.length})</span>
                        </h3>
                        <button className="clear-all-btn" onClick={handleClearAll}>
                            Clear All
                        </button>
                    </div>

                    <div className="downloads-list">
                        {tracks.map(track => (
                            <div key={track.id} className="download-item local-file">
                                <div className="download-item-info">
                                    <div className="download-item-header">
                                        <span className="download-item-icon">🎵</span>
                                        <span className="download-item-name">{track.name}</span>
                                        <span className="download-badge download-badge-success">Local</span>
                                    </div>
                                    <div className="download-item-meta">
                                        {formatSize(track.fileSize)} · Imported just now
                                    </div>
                                </div>

                                <div className="download-controls">
                                    <button
                                        className="download-control-btn download"
                                        onClick={() => onPlayTrack(track)}
                                        title="Play"
                                    >
                                        ▶ Play
                                    </button>
                                    <button
                                        className="download-control-btn delete"
                                        onClick={() => handleRemove(track.id)}
                                        title="Remove"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tracks.length === 0 && (
                <div className="downloads-empty-state">
                    <div className="empty-state-icon">🎧</div>
                    <h3>No Music Imported</h3>
                    <p>Import your own MP3 files to play them offline.</p>
                </div>
            )}
        </div>
    );
};

export default DownloadsView;
