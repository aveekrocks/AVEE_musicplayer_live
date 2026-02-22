import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ContextualCard = ({ data, isVisible, onClose }) => {
    if (!data || !isVisible) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                style={{
                    position: 'absolute',
                    bottom: '120px', // Above controls
                    right: '20px',
                    width: '300px',
                    background: 'rgba(20, 20, 20, 0.85)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    padding: '16px',
                    color: '#fff',
                    zIndex: 50,
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                    overflow: 'hidden'
                }}
                className="contextual-card"
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{
                        fontSize: '0.75rem',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        opacity: 0.7,
                        background: 'rgba(255,255,255,0.1)',
                        padding: '2px 8px',
                        borderRadius: '4px'
                    }}>
                        {data.type}
                    </span>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#fff',
                            opacity: 0.5,
                            cursor: 'pointer',
                            fontSize: '1.2rem',
                            padding: '0 4px'
                        }}
                    >
                        ×
                    </button>
                </div>

                <p style={{
                    fontSize: '0.95rem',
                    lineHeight: '1.5',
                    opacity: 0.9,
                    margin: 0,
                    fontStyle: data.type === 'Story' ? 'italic' : 'normal'
                }}>
                    {data.content}
                </p>

                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: 'linear-gradient(90deg, var(--primary, #0dfbad), transparent)'
                }} />
            </motion.div>
        </AnimatePresence>
    );
};

export default ContextualCard;
