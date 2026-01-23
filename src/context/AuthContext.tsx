import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import EncryptedStorage from 'react-native-encrypted-storage';
import { api } from '../api/client';

interface User {
    id: number;
    username: string;
    role: string;
    tenantId: number | null;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => Promise<void>;
    logout: () => Promise<void>;
    isAuthenticated: boolean;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadStorageData();
    }, []);

    const loadStorageData = async () => {
        try {
            const storedToken = await EncryptedStorage.getItem('auth_token');
            const storedUser = await EncryptedStorage.getItem('user_info');

            if (storedToken && storedUser) {
                setToken(storedToken);
                setUser(JSON.parse(storedUser));
                // Set default header for axios
                api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
            }
        } catch (error) {
            console.error('Failed to load auth data', error);
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (newToken: string, newUser: User) => {
        setToken(newToken);
        setUser(newUser);
        api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
        await EncryptedStorage.setItem('auth_token', newToken);
        await EncryptedStorage.setItem('user_info', JSON.stringify(newUser));
    };

    const logout = async () => {
        setToken(null);
        setUser(null);
        delete api.defaults.headers.common['Authorization'];
        await EncryptedStorage.removeItem('auth_token');
        await EncryptedStorage.removeItem('user_info');
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
