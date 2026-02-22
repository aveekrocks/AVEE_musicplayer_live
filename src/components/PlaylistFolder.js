import React, { useState } from 'react';

const PlaylistFolder = ({
    item,
    level = 0,
    onToggle,
    onPlay,
    onRename,
    onDelete,
    onDragStart,
    onDragOver,
    onDragEnter,
    onDragLeave,
    onDrop,
    children,
    pinnedTrackIds = [],
    onPinTrack,
    isPinned
}) => {
    const [isRenaming, setIsRenaming] = useState(false);
    const [newName, setNewName] = useState(item.name);
    const [showMenu, setShowMenu] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);

    const isFolder = item.type === 'folder';
    const indentWidth = level * 20;

    const handleDragStart = (e) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('itemId', item.id);
        e.dataTransfer.setData('itemType', item.type);
        if (onDragStart) onDragStart(item);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        if (onDragOver) onDragOver(e, item);
    };

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
        if (onDragEnter) onDragEnter(e, item);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (onDragLeave) onDragLeave(e, item);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        const draggedItemId = e.dataTransfer.getData('itemId');
        const draggedItemType = e.dataTransfer.getData('itemType');

        if (onDrop) {
            onDrop(draggedItemId, item.id, draggedItemType);
        }
    };

    const handleRenameSubmit = () => {
        if (newName.trim() && newName !== item.name) {
            onRename(item.id, newName.trim(), item.type);
        }
        setIsRenaming(false);
        setNewName(item.name);
    };

    const handleRenameKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleRenameSubmit();
        } else if (e.key === 'Escape') {
            setIsRenaming(false);
            setNewName(item.name);
        }
    };

    return (
        <div className="playlist-folder-item">
            <div
                className={`playlist-folder-header ${isDragOver ? 'drag-over' : ''} ${isFolder ? 'folder' : 'playlist'} ${isPinned ? 'pinned' : ''}`}
                style={{ paddingLeft: `${indentWidth + 8}px` }}
                draggable
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={isFolder ? handleDrop : undefined}
                onContextMenu={(e) => {
                    e.preventDefault();
                    setShowMenu(!showMenu);
                }}
            >
                {isFolder && (
                    <button
                        className="folder-chevron"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggle(item.id);
                        }}
                    >
                        {item.isExpanded ? '▼' : '▶'}
                    </button>
                )}

                {isFolder ? (
                    <span className="folder-icon">{item.isExpanded ? '📂' : '📁'}</span>
                ) : (
                    <span className="playlist-icon">🎵</span>
                )}

                {/* Refined Pin Button */}
                <button
                    className="pin-btn"
                    onClick={(e) => {
                        e.stopPropagation();
                        onPinTrack(item.id);
                    }}
                    title={isPinned ? "Unpin" : "Pin to top"}
                >
                    {isPinned ? '📌' : '📍'}
                </button>

                {isRenaming ? (
                    <input
                        type="text"
                        className="rename-input"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onBlur={handleRenameSubmit}
                        onKeyDown={handleRenameKeyDown}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                    />
                ) : (
                    <span
                        className="folder-name"
                        onClick={() => {
                            if (isFolder) {
                                onToggle(item.id);
                            } else {
                                // Show playlist tracks
                                onPlay(item);
                            }
                        }}
                    >
                        {item.name}
                        {!isFolder && item.tracks && (
                            <span className="track-count"> ({item.tracks.length})</span>
                        )}
                    </span>
                )}

                {showMenu && (
                    <div className="context-menu" onMouseLeave={() => setShowMenu(false)}>
                        <button onClick={() => { setIsRenaming(true); setShowMenu(false); }}>
                            Rename
                        </button>
                        <button onClick={() => { onDelete(item.id, item.type); setShowMenu(false); }}>
                            Delete
                        </button>
                    </div>
                )}
            </div>

            {isFolder && item.isExpanded && children && (
                <div className="folder-children">
                    {children}
                </div>
            )}
        </div>
    );
};

export default PlaylistFolder;
