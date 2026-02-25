import axios from 'axios';
import EncryptedStorage from 'react-native-encrypted-storage';
import { Platform } from 'react-native';

export let API_URL = 'https://api.monitorix.co.in';

export const setApiUrl = (url: string) => {
    API_URL = url;
    api.defaults.baseURL = url;
};

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(async (config) => {
    try {
        const token = await EncryptedStorage.getItem('auth_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    } catch (error) {
        console.error('Error fetching token', error);
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response ? error.response.status : null;

        if (status === 401) {
            // Handle unauthorized (session expired)
            console.log('Session expired');
        } else if (status === 403) {
            console.log('Forbidden access');
        } else if (status >= 500) {
            console.log('Server Error');
        }

        return Promise.reject(error);
    }
);
