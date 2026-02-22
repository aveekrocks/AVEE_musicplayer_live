import React from 'react';
import '../styles.css';

const SettingsModal = ({ isOpen, onClose, settings, onSettingsChange }) => {
    if (!isOpen) return null;

    const handleToggle = () => {
        onSettingsChange({
            ...settings,
            normalization: !settings.normalization
        });
    };

    const handleLufsChange = (e) => {
        onSettingsChange({
            ...settings,
            targetLUFS: parseInt(e.target.value)
        });
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content settings-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Audio Settings</h2>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="modal-body">
                    <div className="setting-row">
                        <div className="setting-info">
                            <h3>Loudness Normalization</h3>
                            <p>Automatically adjust volume to maintain consistent loudness across tracks.</p>
                        </div>
                        <label className="switch">
                            <input
                                type="checkbox"
                                checked={settings.normalization}
                                onChange={handleToggle}
                            />
                            <span className="slider round"></span>
                        </label>
                    </div>

                    {settings.normalization && (
                        <div className="setting-row vertical">
                            <div className="setting-info">
                                <h3>Target Loudness</h3>
                                <p>Target LUFS: {settings.targetLUFS} dB</p>
                            </div>
                            <div className="range-container">
                                <span className="range-label">-30 LUFS</span>
                                <input
                                    type="range"
                                    min="-30"
                                    max="-5"
                                    value={settings.targetLUFS}
                                    onChange={handleLufsChange}
                                    className="settings-range"
                                />
                                <span className="range-label">-5 LUFS</span>
                            </div>
                            <p className="setting-note">
                                Standard Targets: -14 (Streaming), -23 (Broadcast)
                            </p>
                        </div>
                    )}

                    <div className="setting-row vertical">
                        <div className="setting-info">
                            <h3>Crossfade Duration</h3>
                            <p>{settings.crossfadeDuration} seconds</p>
                        </div>
                        <div className="range-container">
                            <span className="range-label">0s</span>
                            <input
                                type="range"
                                min="0"
                                max="12"
                                step="1"
                                value={settings.crossfadeDuration || 0}
                                onChange={(e) => onSettingsChange({ ...settings, crossfadeDuration: parseInt(e.target.value) })}
                                className="settings-range"
                            />
                            <span className="range-label">12s</span>
                        </div>
                    </div>

                    <div className="setting-row">
                        <div className="setting-info">
                            <h3>Visualizer</h3>
                            <p>Real-time audio reactive animations</p>
                        </div>
                        <select
                            value={settings.visualizerMode || 'off'}
                            onChange={(e) => onSettingsChange({ ...settings, visualizerMode: e.target.value })}
                            className="settings-select"
                        >
                            <option value="off">Off</option>
                            <option value="minimal">Minimal</option>
                            <option value="immersive">Immersive</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;

