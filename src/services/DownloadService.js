/**
 * LocalMusicService
 * Manages imported local audio files for offline playback.
 * Uses Blob URLs for session-based playback.
 * NOTE: Browser security prevents persistent file access without re-selection.
 * This service manages the session's file list.
 */

class LocalMusicService {
    constructor() {
        this.tracks = [];
        this.listeners = [];
    }

    /**
     * Subscribe to state changes
     */
    subscribe(callback) {
        this.listeners.push(callback);
        // Initial call
        callback(this.tracks);
        return () => {
            this.listeners = this.listeners.filter(cb => cb !== callback);
        };
    }

    notifyListeners() {
        this.listeners.forEach(cb => cb(this.tracks));
    }

    /**
     * Import files from an input event
     * @param {FileList} fileList 
     */
    importFiles(fileList) {
        const newTracks = Array.from(fileList)
            .filter(file => file.type.startsWith('audio/'))
            .map(file => {
                // Create a temporary object URL for the file
                // This works for the duration of the page session
                const objectUrl = URL.createObjectURL(file);

                return {
                    id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    name: file.name.replace(/\.[^/.]+$/, ""), // Remove extension
                    artist: 'Local File',
                    album: 'Offline Music',
                    image: null, // Could extract metadata later if needed
                    url: objectUrl,
                    source: 'local',
                    duration: 0, // Will be determined on load
                    fileSize: file.size,
                    addedAt: Date.now()
                };
            });

        this.tracks = [...this.tracks, ...newTracks];
        this.notifyListeners();
        return newTracks.length;
    }

    /**
     * Remove a track and revoke its URL to free memory
     */
    removeTrack(trackId) {
        const track = this.tracks.find(t => t.id === trackId);
        if (track) {
            URL.revokeObjectURL(track.url);
            this.tracks = this.tracks.filter(t => t.id !== trackId);
            this.notifyListeners();
        }
    }

    /**
     * Clear all tracks
     */
    clearAll() {
        this.tracks.forEach(t => URL.revokeObjectURL(t.url));
        this.tracks = [];
        this.notifyListeners();
    }

    getTracks() {
        return this.tracks;
    }
}

export const localMusicService = new LocalMusicService();

// Export as downloadService for compatibility with existing imports initially, 
// but we should refactor usages.
export const downloadService = {
    // Adapter to match old API where needed, or we just replace imports
    // For now, let's keep the file clean and we will update imports in App.js
};
