import React from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import '../styles.css';

const QueueDrawer = ({
    isOpen,
    onClose,
    queue,
    currentTrack,
    onReorder,
    onPlayTrack,
    onRemoveTrack,
    onClearQueue,
    onSaveQueue
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        className="modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        style={{ zIndex: 9998 }}
                    />
                    <motion.div
                        className="queue-drawer"
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        onClick={(e) => e.stopPropagation()}
                        style={{ zIndex: 9999 }}
                    >
                        <div className="queue-header">
                            <div className="header-top">
                                <h2>Play Queue</h2>
                                <button className="close-btn" onClick={onClose}>&times;</button>
                            </div>
                            <div className="queue-actions">
                                <button className="action-btn-sm" onClick={onSaveQueue} disabled={queue.length === 0}>
                                    💾 Save
                                </button>
                                <button className="action-btn-sm danger" onClick={onClearQueue} disabled={queue.length === 0}>
                                    🗑 Clear
                                </button>
                            </div>
                        </div>

                        <div className="queue-content">
                            {queue.length === 0 ? (
                                <div className="empty-state-small">
                                    <p>Queue is empty</p>
                                    <span style={{ fontSize: '2rem' }}>👻</span>
                                </div>
                            ) : (
                                <Reorder.Group axis="y" values={queue} onReorder={onReorder} className="reorder-list">
                                    {queue.map((track) => (
                                        <Reorder.Item key={track.id} value={track} className="queue-item-wrapper">
                                            <div className={`queue-item ${currentTrack?.id === track.id ? 'active' : ''}`}>
                                                <div className="drag-handle">
                                                    ⋮⋮
                                                </div>
                                                <div className="track-thumb-sm" onClick={() => onPlayTrack(track)}>
                                                    {track.image ? <img src={track.image} alt={track.name} /> : '🎵'}
                                                    <div className="play-overlay">▶</div>
                                                </div>
                                                <div className="track-info-sm">
                                                    <span className="name">{track.name}</span>
                                                    <span className="artist">{track.artist}</span>
                                                </div>
                                                <button
                                                    className="remove-btn"
                                                    onClick={(e) => { e.stopPropagation(); onRemoveTrack(track.id); }}
                                                >
                                                    &times;
                                                </button>
                                            </div>
                                        </Reorder.Item>
                                    ))}
                                </Reorder.Group>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default QueueDrawer;
