import React from 'react';

const Skeleton = ({ type = 'track-card', count = 6 }) => {
    const renderTrackCard = () => (
        <div className="skeleton-track-card">
            <div className="skeleton-image"></div>
            <div className="skeleton-content">
                <div className="skeleton-text skeleton-title"></div>
                <div className="skeleton-text skeleton-artist"></div>
            </div>
        </div>
    );

    return (
        <div className="skeleton-grid">
            {Array.from({ length: count }, (_, i) => (
                <div key={i}>
                    {renderTrackCard()}
                </div>
            ))}
        </div>
    );
};

export default Skeleton;
