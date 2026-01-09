import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { api } from '../api/client';
import EncryptedStorage from 'react-native-encrypted-storage';
import { styled } from 'nativewind';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTextInput = styled(TextInput);
const StyledTouchableOpacity = styled(TouchableOpacity);

export default function LoginScreen({ navigation }: any) {
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('admin123');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        setLoading(true);
        try {
            const response = await api.post('/api/auth/login', {
                username,
                password,
            });

            const { token, user } = response.data;
            await EncryptedStorage.setItem('auth_token', token);
            await EncryptedStorage.setItem('user_info', JSON.stringify(user));

            Alert.alert('Success', 'Logged in successfully');
            navigation.replace('Home');
        } catch (error: any) {
            console.error(error);
            Alert.alert('Login Failed', error.response?.data?.detail || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <StyledView className="flex-1 justify-center p-6 bg-slate-900">
            <StyledText className="text-3xl font-bold text-white mb-8 text-center">WatchSec Login</StyledText>

            <StyledView className="mb-4">
                <StyledText className="text-gray-300 mb-2">Username</StyledText>
                <StyledTextInput
                    className="bg-slate-800 text-white p-4 rounded-lg border border-slate-700"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                />
            </StyledView>

            <StyledView className="mb-6">
                <StyledText className="text-gray-300 mb-2">Password</StyledText>
                <StyledTextInput
                    className="bg-slate-800 text-white p-4 rounded-lg border border-slate-700"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
            </StyledView>

            <StyledTouchableOpacity
                className="bg-indigo-600 p-4 rounded-lg items-center"
                onPress={handleLogin}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <StyledText className="text-white font-bold text-lg">Sign In</StyledText>
                )}
            </StyledTouchableOpacity>
        </StyledView>
    );
}
