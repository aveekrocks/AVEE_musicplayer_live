import React, { useState, useEffect, useCallback, useRef } from 'react';
import SearchBar from './components/SearchBar';
import Player from './components/Player';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';
import Visualizer from './components/Visualizer';
import Skeleton from './components/Skeleton';
import WeeklyPlaylist from './components/WeeklyPlaylist';
import WeeklyArchive from './components/WeeklyArchive';
import RadioView from './components/RadioView';
import QueueDrawer from './components/QueueDrawer';
import DownloadsView from './components/DownloadsView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { syncService } from './services/SyncService';
import { weeklyPlaylistService } from './services/WeeklyPlaylistService';
import { radioService } from './services/RadioService';
import { playlistService } from './services/PlaylistService';
// import { extractColors, rgbToString } from './utils/themeUtils'; // DISABLED FOR STABILITY
import ErrorBoundary from './components/ErrorBoundary';
import './styles.css';

// Constants
const API_KEY = 'AIzaSyDrJryM-avmpsqmj3hlb7DE6SjW4In7xTA'; // Replace with a valid YouTube API Key
const BASE_URL = 'https://www.googleapis.com/youtube/v3/search';

// Helper for Genre Iconography (Abstract SVG Glyphs)
const formatRelativeTime = (dateString) => {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(dateString).toLocaleDateString();
};

const groupHistoryByDate = (history) => {
  const groups = {};
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  history.forEach(item => {
    const date = new Date(item.playedAt).toDateString();
    let label = date;
    if (date === today) label = 'Today';
    else if (date === yesterday) label = 'Yesterday';
    else label = new Date(item.playedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    if (!groups[label]) groups[label] = [];
    groups[label].push(item);
  });

  return Object.keys(groups).map(date => ({
    date,
    items: groups[date]
  }));
};

const GenreIcon = ({ genre }) => {
  const getIcon = (g) => {
    const genreLower = g.toLowerCase();

    if (genreLower.includes('jazz')) {
      // Abstract saxophone curve
      return <path d="M14,4c-1.1,0-2,0.9-2,2s0.9,2,2,2h2v4c0,2.2-1.8,4-4,4s-4-1.8-4-4V5c0-1.7-1.3-3-3-3S2,3.3,2,5v14c0,1.7,1.3,3,3,3s3-1.3,3-3 v-4c0-2.2,1.8-4,4-4s4,1.8,4,4V8h2c1.1,0,2-0.9,2-2S19.1,4,18,4H14z" />;
    }

    if (genreLower.includes('hip hop')) {
      // Microphone outline (no grill detail)
      return <path d="M12,2c-2.8,0-5,2.2-5,5v5c0,2.8,2.2,5,5,5s5-2.2,5-5V7C17,4.2,14.8,2,12,2z M15,12c0,1.7-1.3,3-3,3s-3-1.3-3-3V7 c0-1.7,1.3-3,3-3s3,1.3,3,3V12z M11,19v3h2v-3c4.1-0.5,7.3-3.8,7.9-8h-2c-0.6,3.1-3.2,5.5-6.4,5.9c-0.2,0.1-0.3,0.1-0.5,0.1 c-3.5,0-6.4-2.7-6.9-6H4.1C4.7,15.2,7.9,18.5,11,19z" />;
    }

    if (genreLower.includes('electronic') || genreLower.includes('techno') || genreLower.includes('mood')) {
      // Oscillator wave / Frequency signal
      return <path d="M1,12c4-8,6-8,11,0s7,8,11,0" />;
    }

    if (genreLower.includes('rock') || genreLower.includes('country') || genreLower.includes('metal')) {
      // Guitar body silhouette
      return <path d="M17.5,10.6c-0.7-1.1-2-1.8-3.3-1.8c-0.6,0-1.2,0.1-1.7,0.4C12.1,9.4,11.5,9.6,11,9.6c-0.5,0-1.1-0.2-1.5-0.5 C9,8.7,8.4,8.6,7.8,8.6c-1.3,0-2.6,0.7-3.3,1.8C3.8,11.5,4.1,13,5.1,13.7c1.1,0.7,2.5,0.4,3.3-0.6c0.3-0.4,0.7-0.6,1.2-0.6 s1.1,0.3,1.5,0.6c0.4,0.3,1,0.5,1.5,0.5c0.6,0,1.1-0.2,1.6-0.5c0.4-0.3,1-0.6,1.5-0.6c0.5,0,1,0.2,1.2,0.6 c0.8,1,2.2,1.3,3.3,0.6C21.3,13,21.6,11.5,20.8,10.6L17.5,10.6z" />;
    }

    if (genreLower.includes('reggae') || genreLower.includes('latin')) {
      // Abstract smooth wave / island vibe
      return <path d="M2,12 c4,-4 8,-4 12,0 s8,4 12,0" />;
    }

    if (genreLower.includes('classical')) {
      // Staff curve or Cello f-hole
      return <path d="M17.5,11.3c0,0-1.4-0.8-2.6-0.8c-1.2,0-2.4,0.8-3.4,2.2c-1.1,1.5-2.2,2.4-3.5,2.4c-1.3,0-2.5-0.9-2.5-2.4 c0-1.5,1.2-2.5,2.5-2.5c0.8,0,1.5,0.4,2.1,1l1.4-1.4c-0.9-0.9-2.2-1.6-3.5-1.6C5.5,8.2,3.5,10.2,3.5,13.3s2,5.1,4.5,5.1 c2.2,0,3.9-1.5,5.5-3.6c1-1.4,2-2.3,3.2-2.3c1.2,0,2.3,0.8,2.3,2c0,1.2-1,1.9-2.1,1.9c-0.8,0-1.4-0.4-1.8-0.9L13.7,17 c0.7,0.8,1.6,1.4,2.8,1.4C19,18.4,21,16.5,21,13.8C21,12.3,19.6,11.3,17.5,11.3z" />;
    }

    // Default abstract musical glyph (Smooth eighth note variant)
    return <path d="M12,4v10.5C11.4,14.2,10.7,14,10,14c-2.2,0-4,1.8-4,4s1.8,4,4,4s4-1.8,4-4V7l4-1.5V3.3L12,4z" />;
  };

  return (
    <svg
      className="genre-glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
    >
      {getIcon(genre)}
    </svg>
  );
};

function App() {
  // --- State Management ---
  const [searchResults, setSearchResults] = useState([]);
  const [playlist, setPlaylist] = useState(() => {
    // Load playlist from localStorage on initial render
    const saved = localStorage.getItem('music_playlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentTrack, setCurrentTrack] = useState(null);
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('player_settings');
    // Default visualizerMode: 'minimal'
    return saved ? JSON.parse(saved) : { normalization: true, targetLUFS: -14, crossfadeDuration: 0, visualizerMode: 'minimal' };
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('home');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off', 'all', 'one'
  const [activeQueue, setActiveQueue] = useState([]); // High-performance playback sequence
  const [isQueueOpen, setIsQueueOpen] = useState(false);

  const [currentView, setCurrentView] = useState('home'); // 'home', 'explore', 'weekly', 'weekly-archive'

  // States for Explore Tab functionality
  const [exploreResults, setExploreResults] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState('');
  const [isExplorationActive, setIsExplorationActive] = useState(false);

  // States for History
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('music_history');
    return saved ? JSON.parse(saved) : [];
  });

  // States for Volume (Lifted Up)
  const [volume, setVolume] = useState(70);
  const [isMuted, setIsMuted] = useState(false);

  // Parallax scroll state
  const [scrollY, setScrollY] = useState(0);

  // Radio state
  const [radioState, setRadioState] = useState({
    active: false,
    seed: null,
    queue: [],
    history: [],
    isLoading: false
  });

  // Pinned tracks state
  const [pinnedTrackIds, setPinnedTrackIds] = useState(() => {
    const saved = localStorage.getItem('music_pinned_tracks');
    return saved ? JSON.parse(saved) : [];
  });

  // Folder tree state
  const [folderTree, setFolderTree] = useState(() => {
    return playlistService.getFolderTree();
  });

  // Track which playlist is currently playing
  const [currentPlaylistId, setCurrentPlaylistId] = useState(null);

  // Force re-render when folder structure changes
  const refreshFolderTree = () => {
    setFolderTree(playlistService.getFolderTree());
  };

  // --- Effects ---

  // Save playlist and history to localStorage
  useEffect(() => {
    localStorage.setItem('music_playlist', JSON.stringify(playlist));
  }, [playlist]);

  useEffect(() => {
    localStorage.setItem('music_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('player_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('music_pinned_tracks', JSON.stringify(pinnedTrackIds));
  }, [pinnedTrackIds]);

  // --- Dynamic Theme Extraction (Temporarily Disabled) ---
  useEffect(() => {
    // Hardcode default neon green to prevent ColorThief crashes
    document.documentElement.style.setProperty('--dynamic-primary-rgb', '13, 251, 173');

    /* 
    const applyTheme = async () => {
        if (!currentTrack?.image) {
           document.documentElement.style.setProperty('--dynamic-primary-rgb', '13, 251, 173');
           return;
        }
        const colors = await extractColors(currentTrack.image);
         // ...
    };
    applyTheme();
    */
  }, [currentTrack]);

  // Initial fetch removed to start at Home
  // useEffect(() => {
  //   handleCategoryClick('billboard');
  // }, []);

  // --- Sync Service Integration ---
  useEffect(() => {
    const unsubscribe = syncService.subscribe((data) => {
      if (data.type === 'PLAYBACK') {
        const { track, isPlaying: remoteIsPlaying } = data.payload;

        // Prevent infinite loops or redundant updates
        if (track && (!currentTrack || track.id !== currentTrack.id)) {
          setCurrentTrack(track);
        }

        if (remoteIsPlaying !== isPlaying) {
          setIsPlaying(remoteIsPlaying);
        }
      }
    });

    return () => unsubscribe();
  }, [currentTrack, isPlaying]);

  // Broadcast State Changes
  useEffect(() => {
    if (currentTrack) {
      // We broadcast high-level state. Detailed time sync happens in Player.js
      syncService.broadcastPlayback(currentTrack, isPlaying, 0);
    }
  }, [currentTrack, isPlaying]);

  // Parallax scroll effect
  useEffect(() => {
    const handleScroll = (e) => {
      const scrollContainer = e.target;
      setScrollY(scrollContainer.scrollTop);
    };

    const scrollContainer = document.querySelector('.scroll-content');
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
      return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }
  }, []);

  // --- API Logic ---
  // AbortController ref to cancel pending requests
  const abortControllerRef = useRef(null);

  const fetchResources = useCallback(async (query, type, maxResults = 6, signal) => {
    const typeParam = type;
    const extraParams = type === 'video' ? '&videoCategoryId=10' : '';
    const response = await fetch(
      `${BASE_URL}?part=snippet&type=${typeParam}&maxResults=${maxResults}&q=${encodeURIComponent(query)}&key=${API_KEY}${extraParams}`,
      { signal }
    );
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    return (data.items || []).map(t => {
      const id = t.id.videoId || t.id.channelId || t.id.playlistId;
      const isChannel = !!t.id.channelId;
      const isPlaylist = !!t.id.playlistId;

      return {
        id: id,
        name: t.snippet.title,
        artist: isChannel ? 'Artist' : t.snippet.channelTitle,
        url: isChannel ? '' : `https://www.youtube.com/watch?v=${id}`,
        image: t.snippet.thumbnails?.high?.url || t.snippet.thumbnails?.default?.url,
        type: isChannel ? 'artist' : (isPlaylist ? 'album' : 'track'),
        loudness: -10 - Math.random() * 14,
        trendingScore: Math.floor(Math.random() * 100)
      };
    });
  }, []);

  const searchTracks = useCallback(async (query, categoryOverride = null) => {
    // If query is empty, clear results
    if (!query || !query.trim()) {
      setSearchResults([]);
      return;
    }

    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setLoading(true);
    setError(null);
    setCurrentView('home');
    setIsExplorationActive(false);

    try {
      // If specific category is selected (and not 'home'), search just that
      // Otherwise, perform concurrent multi-search
      const category = categoryOverride || selectedCategory;

      if (category === 'home' || category === 'all') {
        // Parallel Fetching for "All" view
        const [songs, artists, albums] = await Promise.all([
          fetchResources(query, 'video', 8, signal),
          fetchResources(query, 'channel', 6, signal),
          fetchResources(query, 'playlist', 6, signal)
        ]);

        setSearchResults({
          songs,
          artists,
          albums
        });
      } else {
        // Single Category Fetch
        let type = 'video';
        if (category === 'artists') type = 'channel';
        if (category === 'albums') type = 'playlist';

        const results = await fetchResources(query, type, 24, signal);
        setSearchResults(results);
      }

    } catch (err) {
      // Ignore abort errors
      if (err.name === 'AbortError') {
        return;
      }
      console.error("Search Error", err);
      setError(err.message || 'Failed to fetch results');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, fetchResources]);

  const handleCategoryClick = useCallback((category) => {
    setSelectedCategory(category);
    if (category === 'songs') {
      searchTracks('popular music songs', 'songs');
    } else if (category === 'artists') {
      searchTracks('top music artists', 'artists');
    } else if (category === 'albums') {
      searchTracks('best music albums playlists', 'albums');
    } else if (category === 'billboard') {
      searchTracks('Billboard Hot 100 Official', 'songs');
    } else if (category === 'home') {
      setSearchResults([]);
    }
  }, [searchTracks]);

  const handleHomeReset = () => {
    setCurrentView('home');
    setSelectedCategory('home');
    setSearchResults([]);
  };

  const handleGenreClick = async (genre) => {
    setLoading(true);
    setError(null);
    setSelectedGenre(genre);
    setIsExplorationActive(true);
    try {
      const response = await fetch(
        `${BASE_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=20&q=${encodeURIComponent(genre)}&key=${API_KEY}`
      );
      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message);
      }

      const tracks = data.items || [];
      const formattedTracks = tracks.map(t => ({
        id: t.id.videoId,
        name: t.snippet.title,
        artist: t.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${t.id.videoId}`,
        image: t.snippet.thumbnails?.high?.url || t.snippet.thumbnails?.default?.url
      }));

      setExploreResults(formattedTracks);
    } catch (err) {
      setError(err.message || 'Failed to fetch results');
      setExploreResults([]);
    } finally {
      setLoading(false);
    }
  };

  const clearExploration = () => {
    setIsExplorationActive(false);
    setExploreResults([]);
    setSelectedGenre('');
  };

  // --- Event Handlers ---

  const handlePlayTrack = (track, sourceList = []) => {
    setCurrentTrack(track);
    setIsPlaying(true);

    // Update active playback queue for continuous play
    if (sourceList && sourceList.length > 0) {
      setActiveQueue(sourceList);
    } else if (!activeQueue.some(t => t.id === track.id)) {
      // If played from somewhere else, at least put this track in queue
      setActiveQueue([track]);
    }

    // Add to History
    setHistory(prev => {
      const entry = { ...track, playedAt: new Date().toISOString() };
      return [entry, ...prev.slice(0, 99)];
    });
  };

  const clearHistory = () => {
    // Removed window.confirm to adhere to "no browser alerts" rule.
    // In a production environment, this would be a custom modal.
    setHistory([]);
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const toggleShuffle = () => setIsShuffle(!isShuffle);

  const toggleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  const handleNext = () => {
    // If radio is active and user manually skipped, update affinity
    if (radioState.active && currentTrack) {
      handleRadioSkip();
    }

    // For radio mode, use radio queue
    const queue = radioState.active ? radioState.queue : (activeQueue.length > 0 ? activeQueue : playlist);
    if (!currentTrack || queue.length === 0) return;

    if (repeatMode === 'one') {
      setCurrentTrack({ ...currentTrack, forceRestart: Date.now() });
      setIsPlaying(true);
      return;
    }

    let nextIndex;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
      nextIndex = (currentIndex + 1) % queue.length;
    }

    // If repeat is off and we reached end
    if (repeatMode === 'off' && !isShuffle) {
      const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
      if (currentIndex === queue.length - 1) {
        setIsPlaying(false);
        return;
      }
    }

    // For radio, also update the queue by removing the current track
    if (radioState.active) {
      setRadioState(prev => ({
        ...prev,
        queue: prev.queue.filter(t => t.id !== currentTrack.id)
      }));
    }

    setCurrentTrack(queue[nextIndex]);
    setIsPlaying(true);
  };

  const handlePrev = () => {
    const queue = activeQueue.length > 0 ? activeQueue : playlist;
    if (!currentTrack || queue.length === 0) return;

    // If replay one, just replay
    if (repeatMode === 'one') {
      setIsPlaying(false);
      setTimeout(() => setIsPlaying(true), 100);
      return;
    }

    let prevIndex;
    if (isShuffle) {
      prevIndex = Math.floor(Math.random() * queue.length);
    } else {
      const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
      prevIndex = (currentIndex - 1 + queue.length) % queue.length;
    }

    setCurrentTrack(queue[prevIndex]);
    setIsPlaying(true);
  };

  const addToPlaylist = (track) => {
    // 1. Add to active playback queue (standard behavior)
    if (!playlist.some(t => t.id === track.id)) {
      setPlaylist([...playlist, track]);
    }

    // 2. Automatically create a library playlist for this track (User Request)
    // "when a user adds a music , it should get pinned in that section creating a playlist"
    try {
      const playlistName = `${track.name} - ${track.artist}`;
      const newPlaylist = playlistService.createPlaylist(playlistName);
      playlistService.updatePlaylistTracks(newPlaylist.id, [track]);

      // Auto-pin it? User said "pinned in that section"
      handlePinTrack(newPlaylist.id);

      refreshFolderTree();
    } catch (error) {
      console.error("Failed to auto-create playlist", error);
    }
  };

  const removeFromPlaylist = (index) => {
    const newPlaylist = [...playlist];
    newPlaylist.splice(index, 1);
    setPlaylist(newPlaylist);
  };

  const clearPlaylist = () => {
    // Removed window.confirm to adhere to "no browser alerts" rule.
    setPlaylist([]);
    setPinnedTrackIds([]); // Clear pinned tracks when playlist is cleared
  };

  const createPlaylist = () => {
    // Functionality coming soon. No-op to avoid alert().
  };

  const handlePinTrack = (trackId) => {
    setPinnedTrackIds(prev => {
      if (prev.includes(trackId)) {
        // Unpin: remove from pinned array
        return prev.filter(id => id !== trackId);
      } else {
        // Pin: add to end of pinned array
        return [...prev, trackId];
      }
    });
  };

  const handleReorderPinnedTracks = (newOrder) => {
    setPinnedTrackIds(newOrder);
  };

  // --- Folder Handlers ---
  // --- Folder Handlers ---
  const handleToggleFolder = (folderId) => {
    playlistService.toggleFolder(folderId);
    refreshFolderTree();
  };

  const handleRenameItem = (itemId, newName, itemType) => {
    if (itemType === 'folder') {
      playlistService.renameFolder(itemId, newName);
    } else {
      playlistService.renamePlaylist(itemId, newName);
    }
    refreshFolderTree();
  };

  const handleDeleteItem = (itemId, itemType) => {
    if (itemType === 'folder') {
      playlistService.deleteFolder(itemId);
    } else {
      playlistService.deletePlaylist(itemId);
    }
    refreshFolderTree();
  };

  const handleMoveItem = (itemId, targetFolderId) => {
    playlistService.moveItem(itemId, targetFolderId);
    refreshFolderTree();
  };

  const handlePlayPlaylist = (playlist) => {
    if (playlist.tracks && playlist.tracks.length > 0) {
      setCurrentPlaylistId(playlist.id);
      handlePlayTrack(playlist.tracks[0], playlist.tracks);
    }
  };

  // Handler for removing track from queue
  const handleRemoveFromQueue = (trackId) => {
    setActiveQueue(prev => prev.filter(track => track.id !== trackId));
  };

  // Handler for clearing entire queue
  const handleClearQueue = () => {
    setActiveQueue([]);
  };

  // Handler for reordering queue
  const handleReorderQueue = (newQueue) => {
    setActiveQueue(newQueue);
  };

  // Handler for unpinning/removing playlist
  const handleUnpinPlaylist = (playlistId) => {
    handlePinTrack(playlistId); // Toggle pin (will unpin if already pinned)
  };

  // Extract playlists from folderTree (only pinned items)
  const extractPlaylists = () => {
    const playlists = [];
    if (!folderTree) return playlists;

    folderTree.forEach(item => {
      if (pinnedTrackIds.includes(item.id)) {
        playlists.push(item);
      }
    });

    // Sort by pin order
    playlists.sort((a, b) => {
      return pinnedTrackIds.indexOf(a.id) - pinnedTrackIds.indexOf(b.id);
    });

    return playlists;
  };

  // --- Radio Handlers ---
  const handleStartRadio = async (track) => {
    try {
      setRadioState(prev => ({ ...prev, isLoading: true }));

      const radio = await radioService.startRadioFromTrack(track, history);

      setRadioState({
        active: true,
        seed: radio.seed,
        queue: radio.queue,
        history: [],
        isLoading: false
      });

      // Start playing first track from radio queue
      if (radio.queue.length > 0) {
        setCurrentTrack(radio.queue[0]);
        setIsPlaying(true);
        setCurrentView('radio');
      }
    } catch (error) {
      console.error('Failed to start radio:', error);
      setRadioState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleExitRadio = () => {
    setRadioState({
      active: false,
      seed: null,
      queue: [],
      history: [],
      isLoading: false
    });
    setActiveQueue([]);
    setCurrentView('home');
  };

  const handleRadioTrackEnd = async () => {
    if (!radioState.active) return;

    // Move current track to history
    if (currentTrack) {
      setRadioState(prev => ({
        ...prev,
        history: [currentTrack, ...prev.history.slice(0, 49)]
      }));

      // Update affinity for completed play
      radioService.updateAffinityData('user_default', currentTrack, 'complete');
    }

    // Check if we need to fetch more tracks
    if (radioState.queue.length <= 3 && !radioState.isLoading) {
      setRadioState(prev => ({ ...prev, isLoading: true }));

      try {
        const newTracks = await radioService.getNextTracks(
          radioState.seed,
          5,
          history,
          radioState.queue
        );

        setRadioState(prev => ({
          ...prev,
          queue: [...prev.queue, ...newTracks],
          isLoading: false
        }));
      } catch (error) {
        console.error('Failed to fetch more radio tracks:', error);
        setRadioState(prev => ({ ...prev, isLoading: false }));
      }
    }
  };

  const handleRadioSkip = () => {
    if (currentTrack && radioState.active) {
      // Update affinity negatively for skipped track
      radioService.updateAffinityData('user_default', currentTrack, 'skip');
    }
  };

  const genres = ["Jazz", "Hip Hop", "Country", "Rock", "Pop", "Classical", "R&B", "Electronic", "Indie", "Blues"];

  return (
    <div className="app-container">
      <div className="main-layout">
        <Sidebar
          currentView={currentView}
          onViewChange={(view) => {
            if (view === 'settings') {
              setIsSettingsOpen(true);
            } else {
              setCurrentView(view);
            }
          }}
          onHomeReset={handleHomeReset}

          // Queue props
          queue={activeQueue}
          currentTrack={currentTrack}
          onPlayTrack={(track) => {
            const trackIndex = activeQueue.findIndex(t => t.id === track.id);
            if (trackIndex !== -1) {
              setCurrentTrack(track);
              setIsPlaying(true);
            }
          }}
          onRemoveFromQueue={handleRemoveFromQueue}
          onReorderQueue={handleReorderQueue}
          onClearQueue={handleClearQueue}

          // Playlist props
          playlists={extractPlaylists()}
          currentPlaylistId={currentPlaylistId}
          onPlayPlaylist={handlePlayPlaylist}
          onUnpinPlaylist={handleUnpinPlaylist}

          // UI state
          isPlaying={isPlaying}
        />

        <div className="content-area">
          <header className="app-header">
            <div className="header-search">
              <SearchBar onSearch={searchTracks} />
            </div>
          </header>

          <main className="scroll-content">
            {currentView === 'home' && (
              <section className="search-results-container">
                {/* Category Chips */}
                <div className="category-chips" style={{ transform: `translateY(${scrollY * 0.3}px)` }}>
                  {[
                    { id: 'home', label: 'Home' },
                    { id: 'billboard', label: 'Billboard Hot 100' },
                    { id: 'songs', label: 'Songs' },
                    { id: 'artists', label: 'Artists' },
                    { id: 'albums', label: 'Albums' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      className={`chip ${selectedCategory === cat.id ? 'active' : ''}`}
                      onClick={() => handleCategoryClick(cat.id)}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="results-header" style={{ transform: `translateY(${scrollY * 0.4}px)` }}>
                  <h2>
                    {(Array.isArray(searchResults) ? searchResults.length > 0 : Object.values(searchResults).some(arr => arr?.length > 0))
                      ? "Top Results"
                      : "Discover"}
                  </h2>
                  {(Array.isArray(searchResults) ? searchResults.length > 0 : Object.values(searchResults).some(arr => arr?.length > 0))
                    && <div className="divider-line"></div>}
                </div>

                {loading && <Skeleton count={12} />}
                {error && <div className="error-message">{error}</div>}

                {/* Empty State */}
                {!loading && !error && (Array.isArray(searchResults) ? searchResults.length === 0 : !Object.values(searchResults).some(arr => arr?.length > 0)) && (
                  <div className="empty-state">
                    <span className="empty-icon">🎹</span>
                    <h3>Start Searching</h3>
                    <p>Find your favorite songs, artists, and albums.</p>
                  </div>
                )}

                {/* Grid Results */}
                {/* Grid Results */}
                {!loading && !error && (
                  <>
                    {Array.isArray(searchResults) ? (
                      searchResults.length > 0 && (
                        <div className="track-grid">
                          {searchResults.map((track, i) => (
                            <div key={i} className="track-card">
                              <div
                                onClick={() => {
                                  if (track.type === 'artist') {
                                    searchTracks(track.name, 'artists');
                                  } else if (track.type === 'album') {
                                    searchTracks(track.name, 'albums');
                                  } else {
                                    handlePlayTrack(track, searchResults);
                                  }
                                }}
                                className="track-card-content"
                              >
                                {track.image ? (
                                  <img src={track.image} alt={track.name} />
                                ) : (
                                  <div className="no-image">🎵</div>
                                )}
                                {/* Render Heat Badge */}
                                {track.badge && (
                                  <div className={`track-badge badge-${track.badge}`}>
                                    {track.badge === 'hot' && '🔥 Hot'}
                                    {track.badge === 'rising' && '📈 Rising'}
                                    {track.badge === 'gem' && '💎 Gem'}
                                  </div>
                                )}
                                <div className="info">
                                  <strong>{track.name}</strong>
                                  <span>{track.artist}</span>
                                </div>
                              </div>
                              <button
                                className="add-to-pl-btn"
                                onClick={(e) => { e.stopPropagation(); addToPlaylist(track); }}
                              >
                                + Add
                              </button>
                              {track.type === 'track' && (
                                <button
                                  className="radio-btn"
                                  onClick={(e) => { e.stopPropagation(); handleStartRadio(track); }}
                                  title="Start Radio"
                                >
                                  📻
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )
                    ) : (
                      // Categorized Object Rendering
                      <div className="categorized-results">
                        {Object.entries(searchResults).map(([category, items]) => (
                          items.length > 0 && (
                            <div key={category} className="result-category-section">
                              <h3 className="category-title">{category.charAt(0).toUpperCase() + category.slice(1)}</h3>
                              <div className="track-grid">
                                {items.map((track, i) => (
                                  <div key={i} className={`track-card ${category === 'artists' ? 'artist-card' : ''}`}>
                                    <div
                                      onClick={() => {
                                        if (track.type === 'artist') {
                                          searchTracks(track.name, 'artists');
                                        } else if (track.type === 'album') {
                                          searchTracks(track.name, 'albums');
                                        } else {
                                          handlePlayTrack(track, items);
                                        }
                                      }}
                                      className="track-card-content"
                                    >
                                      {track.image ? (
                                        <img src={track.image} alt={track.name} />
                                      ) : (
                                        <div className="no-image">🎵</div>
                                      )}
                                      <div className="info">
                                        <strong>{track.name}</strong>
                                        <span>{track.artist}</span>
                                      </div>
                                    </div>
                                    {track.type === 'track' && (
                                      <>
                                        <button
                                          className="add-to-pl-btn"
                                          onClick={(e) => { e.stopPropagation(); addToPlaylist(track); }}
                                        >
                                          +
                                        </button>
                                        <button
                                          className="radio-btn"
                                          onClick={(e) => { e.stopPropagation(); handleStartRadio(track); }}
                                        >
                                          📻
                                        </button>
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {currentView === 'explore' && (
              <section className="explore-view">
                {!isExplorationActive ? (
                  <>
                    <div className="explore-header">
                      <h1>Explore Music</h1>
                      <p className="explore-subtext">Discover new sounds across different genres</p>
                    </div>

                    <div className="explore-content">
                      <div className="featured-banner" onClick={() => handleGenreClick('Trending Now')}>
                        <div className="featured-overlay">
                          <span className="featured-tag">Editorial</span>
                          <h2>Trending Now</h2>
                          <p>The sounds defining the current moment.</p>
                        </div>
                      </div>
                      <div className="explore-section">
                        <div className="section-header">
                          <h3>Genres</h3>
                        </div>
                        <div className="genre-grid">
                          {['Jazz', 'Hip Hop', 'Rock', 'Electronic', 'Classical', 'Pop', 'R&B', 'Country', 'Latin', 'Reggae', 'Metal'].map(genre => (
                            <div key={genre} className="genre-card" onClick={() => handleGenreClick(genre)}>
                              <GenreIcon genre={genre} />
                              <h3>{genre}</h3>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="explore-section mood-section">
                        <div className="section-header">
                          <h3>Browse by Mood</h3>
                        </div>
                        <div className="mood-scroll-container">
                          {['Chill', 'Focus', 'Workout', 'Party', 'Sleep', 'Sad', 'Happy', 'Late Night'].map(mood => (
                            <div key={mood} className="mood-card" onClick={() => handleGenreClick(mood)}>
                              <GenreIcon genre="mood" />
                              <span>{mood}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="explore-results">
                    <div className="explore-header">
                      <div className="header-top">
                        <button className="back-btn" onClick={clearExploration}>← Back</button>
                        <h1>{selectedGenre}</h1>
                      </div>
                      <p className="explore-subtext">Showing top results for {selectedGenre}</p>
                    </div>

                    {loading && <Skeleton count={8} />}
                    {error && <div className="error-message">{error}</div>}

                    {!loading && !error && exploreResults.length > 0 && (
                      <div className="track-grid">
                        {exploreResults.map((track, i) => (
                          <div key={i} className="track-card">
                            <div onClick={() => handlePlayTrack(track, exploreResults)} className="track-card-content">
                              {track.image ? (
                                <img src={track.image} alt={track.name} />
                              ) : (
                                <div className="no-image">🎵</div>
                              )}
                              <div className="info">
                                <strong>{track.name}</strong>
                                <span>{track.artist}</span>
                              </div>
                            </div>
                            <button
                              className="add-to-pl-btn"
                              onClick={(e) => { e.stopPropagation(); addToPlaylist(track); }}
                            >
                              + Add
                            </button>
                            <button
                              className="radio-btn"
                              onClick={(e) => { e.stopPropagation(); handleStartRadio(track); }}
                              title="Start Radio"
                            >
                              📻
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
            {currentView === 'history' && (
              <section className="history-view">
                <div className="view-header">
                  <div className="header-info">
                    <h1>Listening History</h1>
                    <p className="subtext">{history.length} songs recently played</p>
                  </div>
                  <button className="clear-history-btn" onClick={clearHistory}>Clear History</button>
                </div>

                <div className="history-list">
                  {history.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">⏳</div>
                      <p>Your history is quiet... for now.</p>
                    </div>
                  ) : (
                    groupHistoryByDate(history).map((group, groupIdx) => (
                      <div key={groupIdx} className="history-group">
                        <h4 className="date-separator">{group.date}</h4>
                        <div className="history-rows">
                          {group.items.map((item, itemIdx) => (
                            <div key={itemIdx} className="history-row" onClick={() => handlePlayTrack(item, history)}>
                              <div className="history-row-left">
                                <img src={item.image} alt={item.name} className="mini-thumb" />
                                <div className="track-info">
                                  <span className="track-name">{item.name}</span>
                                  <span className="track-artist">{item.artist}</span>
                                </div>
                              </div>
                              <div className="history-row-right">
                                <span className="timestamp">{formatRelativeTime(item.playedAt)}</span>
                                <div className="row-actions">
                                  <button onClick={(e) => { e.stopPropagation(); handlePlayTrack(item, history); }} title="Play">▶</button>
                                  <button onClick={(e) => { e.stopPropagation(); addToPlaylist(item); }} title="Add to Playlist">+</button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}
            {currentView === 'weekly' && (
              <WeeklyPlaylist
                userId={"user_default"}
                history={history}
                onPlayTrack={handlePlayTrack}
                onAddToPlaylist={addToPlaylist}
                onViewArchive={() => setCurrentView('weekly-archive')}
              />
            )}
            {currentView === 'weekly-archive' && (
              <WeeklyArchive
                userId={"user_default"}
                onPlayTrack={handlePlayTrack}
                onAddToPlaylist={addToPlaylist}
                onBack={() => setCurrentView('weekly')}
              />
            )}
            {currentView === 'radio' && (
              <RadioView
                radioState={radioState}
                onPlayTrack={handlePlayTrack}
                onAddToPlaylist={addToPlaylist}
                onExitRadio={handleExitRadio}
                onSkipTrack={handleRadioSkip}
              />
            )}
            {currentView === 'downloads' && (
              <DownloadsView
                playlists={playlistService.getAllPlaylists()}
                onViewChange={setCurrentView}
                onPlayTrack={handlePlayTrack}
              />
            )}
          </main>
        </div>
      </div>

      <nav className="mobile-bottom-nav">
        <button
          className={`mobile-nav-item ${currentView === 'home' ? 'active' : ''}`}
          onClick={() => setCurrentView('home')}
        >
          <span className="icon">🏠</span>
          <span className="label">Music</span>
        </button>
        <button
          className={`mobile-nav-item ${currentView === 'explore' ? 'active' : ''}`}
          onClick={() => setCurrentView('explore')}
        >
          <span className="icon">🧭</span>
          <span className="label">Explore</span>
        </button>
        <button
          className={`mobile-nav-item ${currentView === 'weekly' ? 'active' : ''}`}
          onClick={() => setCurrentView('weekly')}
        >
          <span className="icon">📅</span>
          <span className="label">Weekly</span>
        </button>
        <button
          className={`mobile-nav-item ${currentView === 'history' ? 'active' : ''}`}
          onClick={() => setCurrentView('history')}
        >
          <span className="icon">⏳</span>
          <span className="label">History</span>
        </button>
      </nav>

      <footer className="player-footer">
        <Player
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onNext={handleNext}
          onPrev={handlePrev}
          onAddToPlaylist={addToPlaylist}
          isShuffle={isShuffle}
          onToggleShuffle={toggleShuffle}
          repeatMode={repeatMode}
          onToggleRepeat={toggleRepeat}
          settings={settings}
          volume={volume}
          isMuted={isMuted}
          onVolumeChange={setVolume}
          onToggleMute={() => setIsMuted(!isMuted)}
          // Radio props
          isRadioActive={radioState.active}
          onRadioTrackEnd={handleRadioTrackEnd}
          onRadioSkip={handleRadioSkip}
          onToggleQueue={() => setIsQueueOpen(!isQueueOpen)}
        />
      </footer>

      {
        settings.visualizerMode === 'immersive' && isPlaying && (
          <div className="immersive-visualizer-overlay">
            <Visualizer mode="immersive" isPlaying={isPlaying} />
          </div>
        )
      }

      < SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSettingsChange={setSettings}
      />

      <QueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        queue={radioState.active ? radioState.queue : (activeQueue.length > 0 ? activeQueue : playlist)}
        currentTrack={currentTrack}
        onReorder={(newQueue) => {
          if (radioState.active) {
            setRadioState(prev => ({ ...prev, queue: newQueue }));
          } else if (activeQueue.length > 0) {
            setActiveQueue(newQueue);
          } else {
            setPlaylist(newQueue);
          }
        }}
        onPlayTrack={handlePlayTrack}
        onRemoveTrack={(id) => {
          if (radioState.active) {
            setRadioState(prev => ({ ...prev, queue: prev.queue.filter(t => t.id !== id) }));
          } else if (activeQueue.length > 0) {
            setActiveQueue(prev => prev.filter(t => t.id !== id));
          } else {
            setPlaylist(prev => prev.filter(t => t.id !== id));
          }
        }}
        onClearQueue={() => {
          if (radioState.active) {
            handleExitRadio();
          } else {
            setActiveQueue([]);
            // Optional: Clear playlist too if it's the source?
            // For now, let's just clear the active queue which stops playback sequence
          }
        }}
        onSaveQueue={() => {
          const queueToSave = radioState.active ? radioState.queue : (activeQueue.length > 0 ? activeQueue : []);
          const newTracks = queueToSave.filter(qTrack => !playlist.some(pTrack => pTrack.id === qTrack.id));
          if (newTracks.length > 0) {
            setPlaylist([...playlist, ...newTracks]);
            // alert(`Saved ${newTracks.length} tracks to your library`);
          }
        }}
      />
    </div>
  );
}

export default function Root() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  );
}
