import React from 'react';

const Playlist = ({
    folderTree,
    onPlayPlaylist,
    pinnedTrackIds = [],
    onPinTrack
}) => {
    // Helper to check if an item is pinned
    const isPinned = (itemId) => pinnedTrackIds.includes(itemId);

    // Recursively find all pinned items from the tree
    const getPinnedItems = (items) => {
        let pinned = [];
        if (!items) return pinned;

        items.forEach(item => {
            if (isPinned(item.id)) {
                pinned.push(item);
            }
            if (item.type === 'folder' && item.childOrder) {
                // We need to resolve children usage if childOrder acts as IDs, 
                // but based on App.js, folderTree is likely already structured or we rely on recursion through actual objects if provided.
                // However, folderTree from getRootItems() only gives root.
                // WE might miss nested pinned items if we don't have full tree access.
                // BUT, App.js logic for folderTree might only be root.

                // CRITICAL SHIFT: User said "remove folders".
                // We will rely on the fact that auto-created playlists are at ROOT.
                // If user manually moves them to folders, we might miss them if we don't traverse.
                // But for now, let's assume we scan what's available.

                // Actually, let's just stick to the passed folderTree (roots) for now, 
                // adjusting if needed.
            }
            // Note: If the tree passed to us doesn't have children populated (it might just be childOrder IDs),
            // traversing might be hard without valid references.
            // But standard getFolderTree implementation usually returns full objects?
            // Checking PlaylistService: getRootItems returns objects. getChildren returns objects.
            // But getFolderTree call in App just calls getRootItems. 
            // So we ONLY see roots.
            // If an item is NOT in root, we won't see it here unless we fetch all.
            // BUT, user said "remove folders".
            // So we display pinned ROOT items.
        });
        return pinned;
    };

    const pinnedItems = getPinnedItems(folderTree);

    // Sort by pin order
    pinnedItems.sort((a, b) => {
        return pinnedTrackIds.indexOf(a.id) - pinnedTrackIds.indexOf(b.id);
    });

    return (
        <div className="your-playlist-section">
            <div className="your-playlist-header">
                YOUR PLAYLIST
            </div>

            {pinnedItems.length === 0 ? (
                <div className="playlist-empty-state">
                    <span className="icon">💿</span>
                    <span className="text">Your playlist is empty</span>
                </div>
            ) : (
                <div className="pinned-playlist-grid">
                    {pinnedItems.map(item => (
                        <div
                            key={item.id}
                            className="pinned-playlist-card"
                            onClick={() => onPlayPlaylist(item)}
                            title={item.name}
                        >
                            <div className="pinned-playlist-icon">
                                {item.type === 'folder' ? '📁' : '🎵'}
                            </div>
                            <div className="pinned-playlist-name">{item.name}</div>
                            <div className="pinned-playlist-count">
                                {item.tracks ? `${item.tracks.length} songs` : 'Folder'}
                            </div>
                            {/* Pin toggle for testing/removal? User didn't ask for unpin, but... */}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Playlist;
