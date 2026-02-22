/**
 * PlaylistService
 * Manages playlist folders and organization with localStorage persistence
 */

const STORAGE_KEY = 'music_playlist_structure';
const LEGACY_PLAYLIST_KEY = 'music_playlist';

class PlaylistService {
    constructor() {
        this.structure = this.loadStructure();
    }

    /**
     * Load playlist structure from localStorage
     */
    loadStructure() {
        try {
            const defaultStructure = {
                folders: [],
                playlists: [],
                rootOrder: []
            };

            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                return {
                    folders: Array.isArray(parsed.folders) ? parsed.folders : [],
                    playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
                    rootOrder: Array.isArray(parsed.rootOrder) ? parsed.rootOrder : []
                };
            }

            // Check for legacy playlist and migrate
            const legacyPlaylist = localStorage.getItem(LEGACY_PLAYLIST_KEY);
            if (legacyPlaylist) {
                return this.migrateLegacyPlaylist(JSON.parse(legacyPlaylist));
            }

            return defaultStructure;
        } catch (error) {
            console.error('Failed to load playlist structure:', error);
            return { folders: [], playlists: [], rootOrder: [] };
        }
    }

    /**
     * Migrate legacy flat playlist to new structure
     */
    migrateLegacyPlaylist(tracks) {
        if (!tracks || tracks.length === 0) {
            return { folders: [], playlists: [], rootOrder: [] };
        }

        // Create a default "My Music" playlist from legacy tracks
        const playlistId = this.generateId('playlist');
        return {
            folders: [],
            playlists: [{
                id: playlistId,
                name: 'My Music',
                parentId: null,
                tracks: tracks,
                createdAt: Date.now()
            }],
            rootOrder: [playlistId]
        };
    }

    /**
     * Save structure to localStorage
     */
    saveStructure() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.structure));
        } catch (error) {
            console.error('Failed to save playlist structure:', error);
        }
    }

    /**
     * Generate unique ID
     */
    generateId(prefix = 'item') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Create a new folder
     */
    createFolder(name, parentId = null) {
        const folder = {
            id: this.generateId('folder'),
            name: name || 'New Folder',
            parentId,
            isExpanded: true,
            createdAt: Date.now()
        };

        this.structure.folders.push(folder);

        // Add to parent's or root order
        if (parentId) {
            const parent = this.structure.folders.find(f => f.id === parentId);
            if (parent) {
                if (!parent.childOrder) parent.childOrder = [];
                parent.childOrder.push(folder.id);
            }
        } else {
            this.structure.rootOrder.push(folder.id);
        }

        this.saveStructure();
        return folder;
    }

    /**
     * Create a new playlist
     */
    createPlaylist(name, parentId = null) {
        const playlist = {
            id: this.generateId('playlist'),
            name: name || 'New Playlist',
            parentId,
            tracks: [],
            createdAt: Date.now()
        };

        this.structure.playlists.push(playlist);

        // Add to parent's or root order
        if (parentId) {
            const parent = this.structure.folders.find(f => f.id === parentId);
            if (parent) {
                if (!parent.childOrder) parent.childOrder = [];
                parent.childOrder.push(playlist.id);
            }
        } else {
            this.structure.rootOrder.push(playlist.id);
        }

        this.saveStructure();
        return playlist;
    }

    /**
     * Delete a folder
     */
    deleteFolder(folderId) {
        const folder = this.structure.folders.find(f => f.id === folderId);
        if (!folder) return false;

        // Get all children
        const children = this.getChildren(folderId);

        // Remove from parent's order
        if (folder.parentId) {
            const parent = this.structure.folders.find(f => f.id === folder.parentId);
            if (parent && parent.childOrder) {
                parent.childOrder = parent.childOrder.filter(id => id !== folderId);
            }
        } else {
            this.structure.rootOrder = this.structure.rootOrder.filter(id => id !== folderId);
        }

        // Delete folder
        this.structure.folders = this.structure.folders.filter(f => f.id !== folderId);

        // Move children to folder's parent
        children.forEach(child => {
            if (child.type === 'folder') {
                const childFolder = this.structure.folders.find(f => f.id === child.id);
                if (childFolder) childFolder.parentId = folder.parentId;
            } else {
                const childPlaylist = this.structure.playlists.find(p => p.id === child.id);
                if (childPlaylist) childPlaylist.parentId = folder.parentId;
            }

            // Add to new parent's order
            if (folder.parentId) {
                const parent = this.structure.folders.find(f => f.id === folder.parentId);
                if (parent) {
                    if (!parent.childOrder) parent.childOrder = [];
                    parent.childOrder.push(child.id);
                }
            } else {
                this.structure.rootOrder.push(child.id);
            }
        });

        this.saveStructure();
        return true;
    }

    /**
     * Delete a playlist
     */
    deletePlaylist(playlistId) {
        const playlist = this.structure.playlists.find(p => p.id === playlistId);
        if (!playlist) return false;

        // Remove from parent's order
        if (playlist.parentId) {
            const parent = this.structure.folders.find(f => f.id === playlist.parentId);
            if (parent && parent.childOrder) {
                parent.childOrder = parent.childOrder.filter(id => id !== playlistId);
            }
        } else {
            this.structure.rootOrder = this.structure.rootOrder.filter(id => id !== playlistId);
        }

        // Delete playlist
        this.structure.playlists = this.structure.playlists.filter(p => p.id !== playlistId);

        this.saveStructure();
        return true;
    }

    /**
     * Rename a folder
     */
    renameFolder(folderId, newName) {
        const folder = this.structure.folders.find(f => f.id === folderId);
        if (folder) {
            folder.name = newName;
            this.saveStructure();
            return true;
        }
        return false;
    }

    /**
     * Rename a playlist
     */
    renamePlaylist(playlistId, newName) {
        const playlist = this.structure.playlists.find(p => p.id === playlistId);
        if (playlist) {
            playlist.name = newName;
            this.saveStructure();
            return true;
        }
        return false;
    }

    /**
     * Toggle folder expanded state
     */
    toggleFolder(folderId) {
        const folder = this.structure.folders.find(f => f.id === folderId);
        if (folder) {
            folder.isExpanded = !folder.isExpanded;
            this.saveStructure();
            return folder.isExpanded;
        }
        return false;
    }

    /**
     * Move item (folder or playlist) to new parent
     */
    moveItem(itemId, targetParentId, position = -1) {
        const item = this.structure.folders.find(f => f.id === itemId) ||
            this.structure.playlists.find(p => p.id === itemId);

        if (!item) return false;

        // Prevent moving folder into itself or its descendants
        if (this.isDescendant(itemId, targetParentId)) {
            return false;
        }

        // Remove from current parent's order
        if (item.parentId) {
            const oldParent = this.structure.folders.find(f => f.id === item.parentId);
            if (oldParent && oldParent.childOrder) {
                oldParent.childOrder = oldParent.childOrder.filter(id => id !== itemId);
            }
        } else {
            this.structure.rootOrder = this.structure.rootOrder.filter(id => id !== itemId);
        }

        // Update parent
        item.parentId = targetParentId;

        // Add to new parent's order
        if (targetParentId) {
            const newParent = this.structure.folders.find(f => f.id === targetParentId);
            if (newParent) {
                if (!newParent.childOrder) newParent.childOrder = [];
                if (position >= 0 && position < newParent.childOrder.length) {
                    newParent.childOrder.splice(position, 0, itemId);
                } else {
                    newParent.childOrder.push(itemId);
                }
            }
        } else {
            if (position >= 0 && position < this.structure.rootOrder.length) {
                this.structure.rootOrder.splice(position, 0, itemId);
            } else {
                this.structure.rootOrder.push(itemId);
            }
        }

        this.saveStructure();
        return true;
    }

    /**
     * Check if targetId is a descendant of itemId
     */
    isDescendant(itemId, targetId) {
        if (itemId === targetId) return true;

        const children = this.getChildren(itemId);
        for (const child of children) {
            if (child.id === targetId || this.isDescendant(child.id, targetId)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Get direct children of a folder
     */
    getChildren(folderId) {
        const folder = this.structure.folders.find(f => f.id === folderId);
        if (!folder || !folder.childOrder) return [];

        return folder.childOrder.map(childId => {
            const childFolder = this.structure.folders.find(f => f.id === childId);
            if (childFolder) return { ...childFolder, type: 'folder' };

            const childPlaylist = this.structure.playlists.find(p => p.id === childId);
            if (childPlaylist) return { ...childPlaylist, type: 'playlist' };

            return null;
        }).filter(Boolean);
    }

    /**
     * Get root level items
     */
    getRootItems() {
        return this.structure.rootOrder.map(itemId => {
            const folder = this.structure.folders.find(f => f.id === itemId);
            if (folder) return { ...folder, type: 'folder' };

            const playlist = this.structure.playlists.find(p => p.id === itemId);
            if (playlist) return { ...playlist, type: 'playlist' };

            return null;
        }).filter(Boolean);
    }

    /**
     * Get complete folder tree
     */
    getFolderTree() {
        return this.getRootItems();
    }

    /**
     * Get all playlists (flattened)
     */
    getAllPlaylists() {
        return this.structure.playlists;
    }

    /**
     * Get playlist by ID
     */
    getPlaylist(playlistId) {
        return this.structure.playlists.find(p => p.id === playlistId);
    }

    /**
     * Update playlist tracks
     */
    updatePlaylistTracks(playlistId, tracks) {
        const playlist = this.structure.playlists.find(p => p.id === playlistId);
        if (playlist) {
            playlist.tracks = tracks;
            this.saveStructure();
            return true;
        }
        return false;
    }

    /**
     * Get complete structure
     */
    getStructure() {
        return this.structure;
    }
}

export const playlistService = new PlaylistService();
