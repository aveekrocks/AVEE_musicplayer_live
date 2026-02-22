import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('music_user');
        // Default to a premium user for demo purposes if no save found
        return saved ? JSON.parse(saved) : { id: 'demo', name: 'Demo User', isPremium: true };
    });

    const login = (username) => {
        // Mock user data
        const newUser = {
            id: 'user_' + Date.now(),
            name: username || 'Music Lover',
            isPremium: true, // Mock Premium Status
            preferences: {
                theme: 'dark'
            }
        };
        setUser(newUser);
        localStorage.setItem('music_user', JSON.stringify(newUser));
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('music_user');
    };

    const value = {
        user,
        login,
        logout,
        isAuthenticated: !!user
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
