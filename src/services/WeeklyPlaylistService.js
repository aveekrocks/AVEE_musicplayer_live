/**
 * WeeklyPlaylistService
 * Manages auto-generated weekly playlists with 7-day refresh cycles and archive functionality
 */

const API_KEY = 'AIzaSyDrJryM-avmpsqmj3hlb7DE6SjW4In7xTA';
const BASE_URL = 'https://www.googleapis.com/youtube/v3/search';

class WeeklyPlaylistService {
    constructor() {
        this.storagePrefix = 'weekly_playlists_';
    }

    /**
     * Get ISO week number from date
     * Format: YYYY-WXX (e.g., 2026-W03)
     */
    getWeekId(date = new Date()) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + 4 - (d.getDay() || 7));
        const yearStart = new Date(d.getFullYear(), 0, 1);
        const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    }

    /**
     * Get start and end dates for a given week
     */
    getWeekDates(weekId) {
        const [year, week] = weekId.split('-W');
        const simple = new Date(year, 0, 1 + (week - 1) * 7);
        const dow = simple.getDay();
        const ISOweekStart = simple;
        if (dow <= 4) {
            ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
        } else {
            ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
        }
        const startDate = new Date(ISOweekStart);
        const endDate = new Date(ISOweekStart);
        endDate.setDate(endDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);

        return {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString()
        };
    }

    /**
     * Check if a playlist week has expired (should be locked)
     */
    isPlaylistLocked(weekId) {
        const currentWeekId = this.getWeekId();
        return weekId < currentWeekId;
    }

    /**
     * Get storage key for user
     */
    getStorageKey(userId) {
        return `${this.storagePrefix}${userId}`;
    }

    /**
     * Load weekly playlists from localStorage
     */
    loadPlaylists(userId) {
        const key = this.getStorageKey(userId);
        const data = localStorage.getItem(key);
        if (!data) {
            return { current: null, archive: [] };
        }
        try {
            return JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse weekly playlists:', e);
            return { current: null, archive: [] };
        }
    }

    /**
     * Save weekly playlists to localStorage
     */
    savePlaylists(userId, data) {
        const key = this.getStorageKey(userId);
        localStorage.setItem(key, JSON.stringify(data));
    }

    /**
     * Get current week's playlist, create if doesn't exist or expired
     */
    async getCurrentWeekPlaylist(userId, history = [], preferences = {}) {
        const currentWeekId = this.getWeekId();
        const data = this.loadPlaylists(userId);

        // Check if current playlist exists and is still valid
        if (data.current && data.current.weekId === currentWeekId) {
            return data.current;
        }

        // Archive old current playlist if it exists
        if (data.current && this.isPlaylistLocked(data.current.weekId)) {
            data.current.locked = true;
            data.archive = [data.current, ...data.archive];
            data.current = null;
        }

        // Generate new playlist for current week
        const newPlaylist = await this.generatePlaylistForWeek(currentWeekId, userId, history, preferences);
        data.current = newPlaylist;
        this.savePlaylists(userId, data);

        return newPlaylist;
    }

    /**
     * Generate a new playlist for a specific week
     */
    async generatePlaylistForWeek(weekId, userId, history = [], preferences = {}) {
        const weekDates = this.getWeekDates(weekId);
        const tracks = await this.fetchTracksForPlaylist(history, preferences);

        return {
            weekId,
            startDate: weekDates.startDate,
            endDate: weekDates.endDate,
            generatedAt: new Date().toISOString(),
            locked: false,
            tracks
        };
    }

    /**
     * Fetch tracks for playlist generation
     * Uses history, preferences, and trending content
     */
    async fetchTracksForPlaylist(history = [], preferences = {}) {
        const tracks = [];
        const seenIds = new Set();

        try {
            // Strategy 1: Get tracks from recent history genres
            const historyGenres = this.extractGenresFromHistory(history);
            if (historyGenres.length > 0) {
                const genreTracks = await this.fetchTracksByGenres(historyGenres.slice(0, 3), 10);
                genreTracks.forEach(track => {
                    if (!seenIds.has(track.id)) {
                        seenIds.add(track.id);
                        tracks.push({ ...track, addedReason: `genre_${track.genre || 'mixed'}` });
                    }
                });
            }

            // Strategy 2: Get trending/popular tracks
            const trendingTracks = await this.fetchTrendingTracks(15);
            trendingTracks.forEach(track => {
                if (!seenIds.has(track.id)) {
                    seenIds.add(track.id);
                    tracks.push({ ...track, addedReason: 'trending' });
                }
            });

            // Strategy 3: Fill remaining with discovery tracks
            if (tracks.length < 25) {
                const discoveryTracks = await this.fetchDiscoveryTracks(30 - tracks.length);
                discoveryTracks.forEach(track => {
                    if (!seenIds.has(track.id)) {
                        seenIds.add(track.id);
                        tracks.push({ ...track, addedReason: 'discovery' });
                    }
                });
            }

            // Shuffle for variety
            return this.shuffleArray(tracks).slice(0, 30);
        } catch (error) {
            console.error('Error generating playlist:', error);
            // Return fallback trending tracks
            return this.fetchTrendingTracks(25);
        }
    }

    /**
     * Extract genres from listening history
     */
    extractGenresFromHistory(history) {
        const genres = ['Pop', 'Rock', 'Jazz', 'Hip Hop', 'Electronic'];
        // In a real implementation, we'd analyze history better
        // For now, return random mix
        return this.shuffleArray(genres).slice(0, 3);
    }

    /**
     * Fetch tracks by specific genres
     */
    async fetchTracksByGenres(genres, maxPerGenre = 5) {
        const allTracks = [];

        for (const genre of genres) {
            try {
                const response = await fetch(
                    `${BASE_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=${maxPerGenre}&q=${encodeURIComponent(genre + ' music')}&key=${API_KEY}`
                );
                const data = await response.json();

                if (data.items) {
                    const tracks = data.items.map(item => this.formatTrack(item, genre));
                    allTracks.push(...tracks);
                }
            } catch (e) {
                console.error(`Failed to fetch ${genre} tracks:`, e);
            }
        }

        return allTracks;
    }

    /**
     * Fetch trending/popular tracks
     */
    async fetchTrendingTracks(maxResults = 20) {
        try {
            const queries = ['trending music 2026', 'popular songs', 'top hits'];
            const query = queries[Math.floor(Math.random() * queries.length)];

            const response = await fetch(
                `${BASE_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=${maxResults}&q=${encodeURIComponent(query)}&key=${API_KEY}`
            );
            const data = await response.json();

            if (data.items) {
                return data.items.map(item => this.formatTrack(item, 'trending'));
            }
        } catch (e) {
            console.error('Failed to fetch trending tracks:', e);
        }

        return [];
    }

    /**
     * Fetch discovery tracks (varied mix)
     */
    async fetchDiscoveryTracks(maxResults = 10) {
        try {
            const queries = ['indie music', 'new music', 'best music mix'];
            const query = queries[Math.floor(Math.random() * queries.length)];

            const response = await fetch(
                `${BASE_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=${maxResults}&q=${encodeURIComponent(query)}&key=${API_KEY}`
            );
            const data = await response.json();

            if (data.items) {
                return data.items.map(item => this.formatTrack(item, 'discovery'));
            }
        } catch (e) {
            console.error('Failed to fetch discovery tracks:', e);
        }

        return [];
    }

    /**
     * Format YouTube API response to track object
     */
    formatTrack(item, genre = '') {
        return {
            id: item.id.videoId,
            name: item.snippet.title,
            artist: item.snippet.channelTitle,
            url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
            image: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
            genre,
            loudness: -10 - Math.random() * 14 // Mock loudness
        };
    }

    /**
     * Get all archived playlists
     */
    getPastPlaylists(userId) {
        const data = this.loadPlaylists(userId);
        return data.archive || [];
    }

    /**
     * Manually refresh current week's playlist
     */
    async refreshCurrentPlaylist(userId, history = [], preferences = {}) {
        const currentWeekId = this.getWeekId();
        const data = this.loadPlaylists(userId);

        // Only allow refresh if it's the current week and not locked
        if (this.isPlaylistLocked(currentWeekId)) {
            throw new Error('Cannot refresh locked playlist');
        }

        const newPlaylist = await this.generatePlaylistForWeek(currentWeekId, userId, history, preferences);
        data.current = newPlaylist;
        this.savePlaylists(userId, data);

        return newPlaylist;
    }

    /**
     * Utility: Shuffle array
     */
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    /**
     * Format week display string
     */
    formatWeekDisplay(weekId) {
        const dates = this.getWeekDates(weekId);
        const start = new Date(dates.startDate);
        const end = new Date(dates.endDate);

        const monthStart = start.toLocaleDateString('en-US', { month: 'short' });
        const monthEnd = end.toLocaleDateString('en-US', { month: 'short' });
        const dayStart = start.getDate();
        const dayEnd = end.getDate();
        const year = start.getFullYear();

        if (monthStart === monthEnd) {
            return `${monthStart} ${dayStart}-${dayEnd}, ${year}`;
        } else {
            return `${monthStart} ${dayStart} - ${monthEnd} ${dayEnd}, ${year}`;
        }
    }
}

export const weeklyPlaylistService = new WeeklyPlaylistService();
