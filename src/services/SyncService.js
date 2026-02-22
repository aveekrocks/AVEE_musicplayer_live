// Service to handle real-time synchronization between tabs/windows
// Uses BroadcastChannel API

class SyncService {
    constructor() {
        this.channel = new BroadcastChannel('music_sync_channel');
        this.listeners = [];

        this.channel.onmessage = (event) => {
            this.listeners.forEach(callback => callback(event.data));
        };
    }

    // Subscribe to updates
    subscribe(callback) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(cb => cb !== callback);
        };
    }

    // Broadcast state changes
    // type: 'PLAYBACK', 'QUEUE', 'SETTINGS', 'COMMAND'
    broadcast(type, payload) {
        this.channel.postMessage({
            type,
            payload,
            timestamp: Date.now()
        });
    }

    // Specific broadcasters
    broadcastPlayback(track, status, time) {
        this.broadcast('PLAYBACK', {
            track,
            isPlaying: status,
            currentTime: time
        });
    }

    broadcastQueue(queue, activeIndex) {
        this.broadcast('QUEUE', { queue, activeIndex });
    }
}

export const syncService = new SyncService();
