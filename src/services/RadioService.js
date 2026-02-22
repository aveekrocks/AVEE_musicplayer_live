/**
 * RadioService
 * Manages infinite radio streams with intelligent similarity matching
 * Based on genre (40%), tempo (30%), and user affinity (30%)
 */

const API_KEY = 'AIzaSyDrJryM-avmpsqmj3hlb7DE6SjW4In7xTA';
const BASE_URL = 'https://www.googleapis.com/youtube/v3/search';

class RadioService {
    constructor() {
        this.affinityStorageKey = 'radio_affinity_';
        this.genreRelations = this.buildGenreRelations();
        this.genreBPM = this.buildGenreBPM();
    }

    /**
     * Build genre relationship map for similarity scoring
     */
    buildGenreRelations() {
        return {
            'Rock': ['Alternative Rock', 'Indie Rock', 'Hard Rock', 'Metal'],
            'Pop': ['Indie Pop', 'Synth Pop', 'Dance Pop', 'K-Pop'],
            'Jazz': ['Blues', 'Soul', 'Funk', 'R&B'],
            'Hip Hop': ['Rap', 'Trap', 'R&B', 'Urban'],
            'Electronic': ['EDM', 'House', 'Techno', 'Dubstep', 'Trance'],
            'Classical': ['Orchestra', 'Piano', 'Chamber Music'],
            'Country': ['Folk', 'Americana', 'Bluegrass'],
            'Metal': ['Hard Rock', 'Rock', 'Heavy Metal', 'Death Metal'],
            'R&B': ['Soul', 'Jazz', 'Hip Hop', 'Funk']
        };
    }

    /**
     * Mock BPM ranges by genre (since YouTube API doesn't provide this)
     */
    buildGenreBPM() {
        return {
            'Electronic': { min: 120, max: 140 },
            'EDM': { min: 125, max: 135 },
            'Hip Hop': { min: 80, max: 110 },
            'Rap': { min: 85, max: 115 },
            'Rock': { min: 110, max: 130 },
            'Metal': { min: 120, max: 160 },
            'Pop': { min: 100, max: 130 },
            'Jazz': { min: 80, max: 120 },
            'Classical': { min: 60, max: 100 },
            'Country': { min: 90, max: 120 },
            'R&B': { min: 70, max: 110 },
            'Soul': { min: 70, max: 100 },
            'default': { min: 90, max: 120 }
        };
    }

    /**
     * Start radio from a specific track
     */
    async startRadioFromTrack(track, userHistory = []) {
        const seed = {
            type: 'track',
            data: track
        };

        const initialQueue = await this.getNextTracks(seed, 10, userHistory);

        return {
            seed,
            queue: initialQueue,
            history: [],
            active: true
        };
    }

    /**
     * Start radio from an artist
     */
    async startRadioFromArtist(artistName, userHistory = []) {
        const seed = {
            type: 'artist',
            data: { name: artistName, genre: this.guessGenreFromArtist(artistName) }
        };

        const initialQueue = await this.getNextTracks(seed, 10, userHistory);

        return {
            seed,
            queue: initialQueue,
            history: [],
            active: true
        };
    }

    /**
     * Get next batch of similar tracks
     */
    async getNextTracks(seed, count = 5, userHistory = [], existingQueue = []) {
        const affinity = this.loadAffinityData();
        const seedData = seed.data;

        // Build search query based on seed
        let searchQuery = '';
        let seedGenre = seedData.genre || 'music';

        if (seed.type === 'track') {
            // Mix of: same artist, similar genre, and related tracks
            const queries = [
                `${seedData.artist} music`,
                `${seedGenre} music`,
                `similar to ${seedData.name}`,
                `${seedGenre} ${this.getRandomYear()} music`
            ];
            searchQuery = queries[Math.floor(Math.random() * queries.length)];
        } else if (seed.type === 'artist') {
            const queries = [
                `${seedData.name} music`,
                `${seedGenre} similar artists`,
                `best ${seedGenre} songs`
            ];
            searchQuery = queries[Math.floor(Math.random() * queries.length)];
        }

        try {
            const response = await fetch(
                `${BASE_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=${count * 3}&q=${encodeURIComponent(searchQuery)}&key=${API_KEY}`
            );
            const data = await response.json();

            if (!data.items || data.items.length === 0) {
                return [];
            }

            // Format and score tracks
            const tracks = data.items.map(item => {
                const track = {
                    id: item.id.videoId,
                    name: item.snippet.title,
                    artist: item.snippet.channelTitle,
                    url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
                    image: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
                    genre: this.guessGenre(item.snippet.title, item.snippet.channelTitle)
                };

                // Calculate similarity score
                const similarity = this.calculateSimilarityScore(seedData, track, affinity);
                // Generate recommendation reason
                const reason = this.generateRecommendationReason(seedData, track, affinity);
                return { ...track, similarityScore: similarity, reason };
            });

            // Filter out duplicates from existing queue and history
            const existingIds = new Set([
                ...existingQueue.map(t => t.id),
                ...userHistory.slice(0, 20).map(h => h.id)
            ]);

            const filtered = tracks.filter(t => !existingIds.has(t.id));

            // Sort by similarity and take top results
            const sorted = filtered.sort((a, b) => b.similarityScore - a.similarityScore);

            // Return top matches that meet threshold (>= 0.5)
            return sorted
                .filter(t => t.similarityScore >= 0.5)
                .slice(0, count);

        } catch (error) {
            console.error('Failed to fetch radio tracks:', error);
            return [];
        }
    }

    /**
     * Generate a human-readable reason for the recommendation
     */
    generateRecommendationReason(seed, candidate, affinity) {
        // 1. Artist Match
        if (seed.artist && candidate.artist === seed.artist) {
            return `More from ${candidate.artist}`;
        }

        // 2. High Affinity (Personal Favorite)
        const trackAffinity = affinity.tracks?.[candidate.id];
        if (trackAffinity && trackAffinity.score > 0.8) {
            return "Based on your listening history";
        }

        // 3. Genre Match
        if (seed.genre && candidate.genre === seed.genre) {
            return `Because you're into ${seed.genre}`;
        }

        // 4. Related Genre
        if (seed.genre) {
            const relations = this.genreRelations[seed.genre] || [];
            if (relations.some(g => g.toLowerCase() === candidate.genre?.toLowerCase())) {
                return `Similar style to ${seed.genre}`;
            }
        }

        // 5. Artist Affinity
        const artistAffinity = affinity.artists?.[candidate.artist];
        if (artistAffinity && artistAffinity.score > 0.7) {
            return "An artist you like";
        }

        // Fallback
        if (seed.name) {
            return `Similar to "${seed.name}"`;
        }

        return "Recommended for you";
    }

    /**
     * Calculate similarity score between seed and candidate track
     * Weights: Genre 40%, Tempo 30%, User Affinity 30%
     */
    calculateSimilarityScore(seedTrack, candidateTrack, affinityData) {
        const genreScore = this.calculateGenreSimilarity(seedTrack.genre, candidateTrack.genre);
        const tempoScore = this.calculateTempoSimilarity(seedTrack.genre, candidateTrack.genre);
        const affinityScore = this.getUserAffinityScore(candidateTrack, affinityData);

        const totalScore = (genreScore * 0.4) + (tempoScore * 0.3) + (affinityScore * 0.3);

        return Math.max(0, Math.min(1, totalScore)); // Clamp to 0-1
    }

    /**
     * Calculate genre similarity
     */
    calculateGenreSimilarity(genre1, genre2) {
        if (!genre1 || !genre2) return 0.3;

        const g1 = genre1.toLowerCase();
        const g2 = genre2.toLowerCase();

        // Exact match
        if (g1 === g2) return 1.0;

        // Check if related genres
        const relations = this.genreRelations[genre1] || [];
        if (relations.some(g => g.toLowerCase() === g2)) return 0.7;

        // Check reverse relation
        for (const [key, values] of Object.entries(this.genreRelations)) {
            if (key.toLowerCase() === g2 && values.some(v => v.toLowerCase() === g1)) {
                return 0.7;
            }
        }

        // Broad category match (contains keywords)
        const keywords1 = g1.split(' ');
        const keywords2 = g2.split(' ');
        const hasCommon = keywords1.some(k => keywords2.includes(k));
        if (hasCommon) return 0.5;

        return 0.2; // No match
    }

    /**
     * Calculate tempo similarity based on mocked BPM
     */
    calculateTempoSimilarity(genre1, genre2) {
        const bpm1 = this.getGenreBPM(genre1);
        const bpm2 = this.getGenreBPM(genre2);

        const diff = Math.abs(bpm1 - bpm2);

        // Perfect match within 10 BPM
        if (diff <= 10) return 1.0;
        // Good match within 20 BPM
        if (diff <= 20) return 0.8;
        // Acceptable within 40 BPM
        if (diff <= 40) return 0.6;
        // Poor match beyond 40 BPM
        return Math.max(0, 1 - (diff / 100));
    }

    /**
     * Get average BPM for a genre
     */
    getGenreBPM(genre) {
        if (!genre) return 110; // Default BPM

        const bpmRange = this.genreBPM[genre] || this.genreBPM['default'];
        return (bpmRange.min + bpmRange.max) / 2;
    }

    /**
     * Get user affinity score for a track
     */
    getUserAffinityScore(track, affinityData) {
        if (!affinityData || !affinityData.tracks) return 0.5; // Neutral for new tracks

        const trackAffinity = affinityData.tracks[track.id];
        if (trackAffinity) {
            return trackAffinity.score;
        }

        // Check artist affinity
        const artistAffinity = affinityData.artists?.[track.artist];
        if (artistAffinity) {
            return artistAffinity.score * 0.8; // Slightly lower than direct track affinity
        }

        // Check genre affinity
        const genreAffinity = affinityData.genres?.[track.genre];
        if (genreAffinity) {
            return genreAffinity.score * 0.6;
        }

        return 0.5; // Neutral default
    }

    /**
     * Update affinity based on user interaction
     */
    updateAffinityData(userId, track, interactionType, duration = null) {
        const affinity = this.loadAffinityData(userId);

        // Initialize structures if needed
        if (!affinity.tracks) affinity.tracks = {};
        if (!affinity.artists) affinity.artists = {};
        if (!affinity.genres) affinity.genres = {};

        // Update track affinity
        if (!affinity.tracks[track.id]) {
            affinity.tracks[track.id] = {
                plays: 0,
                skips: 0,
                completionRate: 0,
                totalDuration: 0,
                lastPlayed: null,
                score: 0.5
            };
        }

        const trackData = affinity.tracks[track.id];

        if (interactionType === 'skip') {
            trackData.skips++;
            trackData.score = Math.max(0, trackData.score - 0.1);
        } else if (interactionType === 'complete') {
            trackData.plays++;
            trackData.completionRate = ((trackData.completionRate * (trackData.plays - 1)) + 1) / trackData.plays;
            trackData.score = Math.min(1, trackData.score + 0.05);
        } else if (interactionType === 'partial' && duration) {
            trackData.plays++;
            const completion = duration; // Assume normalized 0-1
            trackData.completionRate = ((trackData.completionRate * (trackData.plays - 1)) + completion) / trackData.plays;
            trackData.score = Math.max(0, Math.min(1, trackData.completionRate));
        }

        trackData.lastPlayed = new Date().toISOString();

        // Update artist affinity
        if (!affinity.artists[track.artist]) {
            affinity.artists[track.artist] = { plays: 0, skips: 0, score: 0.5 };
        }

        if (interactionType === 'skip') {
            affinity.artists[track.artist].skips++;
            affinity.artists[track.artist].score = Math.max(0, affinity.artists[track.artist].score - 0.05);
        } else if (interactionType === 'complete' || interactionType === 'partial') {
            affinity.artists[track.artist].plays++;
            affinity.artists[track.artist].score = Math.min(1, affinity.artists[track.artist].score + 0.03);
        }

        // Update genre affinity
        if (track.genre) {
            if (!affinity.genres[track.genre]) {
                affinity.genres[track.genre] = { score: 0.5 };
            }

            if (interactionType === 'skip') {
                affinity.genres[track.genre].score = Math.max(0, affinity.genres[track.genre].score - 0.03);
            } else if (interactionType === 'complete' || interactionType === 'partial') {
                affinity.genres[track.genre].score = Math.min(1, affinity.genres[track.genre].score + 0.02);
            }
        }

        this.saveAffinityData(userId, affinity);
    }

    /**
     * Load affinity data from localStorage
     */
    loadAffinityData(userId = 'user_default') {
        const key = `${this.affinityStorageKey}${userId}`;
        const data = localStorage.getItem(key);

        if (!data) {
            return { tracks: {}, artists: {}, genres: {} };
        }

        try {
            return JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse affinity data:', e);
            return { tracks: {}, artists: {}, genres: {} };
        }
    }

    /**
     * Save affinity data to localStorage
     */
    saveAffinityData(userId, data) {
        const key = `${this.affinityStorageKey}${userId}`;
        localStorage.setItem(key, JSON.stringify(data));
    }

    /**
     * Guess genre from track/artist name (simple heuristics)
     */
    guessGenre(title, artist) {
        const text = `${title} ${artist}`.toLowerCase();

        const genreKeywords = {
            'Rock': ['rock', 'metal', 'punk', 'grunge'],
            'Hip Hop': ['hip hop', 'rap', 'trap', 'freestyle'],
            'Jazz': ['jazz', 'blues', 'swing'],
            'Classical': ['classical', 'symphony', 'orchestra', 'piano', 'violin'],
            'Electronic': ['electronic', 'edm', 'techno', 'house', 'dubstep'],
            'Pop': ['pop', 'chart', 'hit'],
            'Country': ['country', 'nashville', 'bluegrass'],
            'R&B': ['r&b', 'rnb', 'soul']
        };

        for (const [genre, keywords] of Object.entries(genreKeywords)) {
            if (keywords.some(keyword => text.includes(keyword))) {
                return genre;
            }
        }

        return 'Pop'; // Default genre
    }

    /**
     * Guess genre from artist name
     */
    guessGenreFromArtist(artistName) {
        return this.guessGenre('', artistName);
    }

    /**
     * Get random year for varied search results
     */
    getRandomYear() {
        const currentYear = new Date().getFullYear();
        const startYear = 1960;
        return Math.floor(Math.random() * (currentYear - startYear + 1)) + startYear;
    }

    /**
     * Clear all affinity data
     */
    clearAffinityData(userId = 'user_default') {
        const key = `${this.affinityStorageKey}${userId}`;
        localStorage.removeItem(key);
    }
}

export const radioService = new RadioService();
