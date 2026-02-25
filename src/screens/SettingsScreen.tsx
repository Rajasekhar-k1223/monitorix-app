import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ScrollView } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';
import { api, setApiUrl, API_URL } from '../api/client';
import { Settings, Lock, Server, Info, Save, LogOut } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledTextInput = styled(TextInput);
const StyledScrollView = styled(ScrollView);

export default function SettingsScreen() {
    const navigation = useNavigation();
    const [currentApiUrl, setCurrentApiUrl] = useState(API_URL);
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [userInfo, setUserInfo] = useState<any>(null);

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const storedUrl = await EncryptedStorage.getItem('api_url');
                if (storedUrl) {setCurrentApiUrl(storedUrl);}

                const user = await EncryptedStorage.getItem('user_info');
                if (user) {setUserInfo(JSON.parse(user));}
            } catch (e) { console.error(e); }
        };
        loadSettings();
    }, []);

    const handleSaveApiUrl = async () => {
        try {
            await EncryptedStorage.setItem('api_url', currentApiUrl);
            setApiUrl(currentApiUrl); // Update runtime client
            Alert.alert('Success', 'API URL updated successfully. Please restart the app for best results.');
        } catch (e) {
            Alert.alert('Error', 'Failed to save API URL');
        }
    };

    const handleChangePassword = async () => {
        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'New passwords do not match');
            return;
        }
        if (newPassword.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters');
            return;
        }

        try {
            const res = await api.post('/api/users/change-password', {
                oldPassword,
                newPassword,
            });

            if (res.status === 200) {
                Alert.alert('Success', 'Password changed successfully');
                setOldPassword('');
                setNewPassword('');
                setConfirmPassword('');
            } else {
                Alert.alert('Error', 'Failed to change password');
            }
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to change password. check your current password.');
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Settings</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView className="p-4">
                {/* App Info Section */}
                <StyledView className="bg-slate-900 p-4 rounded-xl mb-6 border border-slate-800">
                    <StyledView className="flex-row items-center mb-4">
                        <Info size={20} color="#60a5fa" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">App Info</StyledText>
                    </StyledView>
                    <StyledText className="text-gray-400 text-sm mb-1">Version: 1.0.0 (Beta)</StyledText>
                    <StyledText className="text-gray-400 text-sm mb-1">User: <StyledText className="text-white font-bold">{userInfo?.username}</StyledText></StyledText>
                    <StyledText className="text-gray-400 text-sm">Role: {userInfo?.role}</StyledText>
                </StyledView>

                {/* API Configuration */}
                <StyledView className="bg-slate-900 p-4 rounded-xl mb-6 border border-slate-800">
                    <StyledView className="flex-row items-center mb-4">
                        <Server size={20} color="#a78bfa" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">Server Configuration</StyledText>
                    </StyledView>

                    <StyledText className="text-gray-400 text-xs mb-2 uppercase font-bold">API Base URL</StyledText>
                    <StyledTextInput
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700 mb-3"
                        value={currentApiUrl}
                        onChangeText={setCurrentApiUrl}
                        placeholder="https://api.example.com"
                        placeholderTextColor="#64748b"
                        autoCapitalize="none"
                    />
                    <StyledTouchableOpacity
                        onPress={handleSaveApiUrl}
                        className="bg-purple-600 p-3 rounded-lg flex-row items-center justify-center"
                    >
                        <Save size={16} color="white" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold">Save Configuration</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>

                {/* Password Change */}
                <StyledView className="bg-slate-900 p-4 rounded-xl mb-6 border border-slate-800">
                    <StyledView className="flex-row items-center mb-4">
                        <Lock size={20} color="#f472b6" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">Security</StyledText>
                    </StyledView>

                    <StyledText className="text-gray-400 text-xs mb-2 uppercase font-bold">Current Password</StyledText>
                    <StyledTextInput
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700 mb-3"
                        secureTextEntry
                        value={oldPassword}
                        onChangeText={setOldPassword}
                    />

                    <StyledText className="text-gray-400 text-xs mb-2 uppercase font-bold">New Password</StyledText>
                    <StyledTextInput
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700 mb-3"
                        secureTextEntry
                        value={newPassword}
                        onChangeText={setNewPassword}
                    />

                    <StyledText className="text-gray-400 text-xs mb-2 uppercase font-bold">Confirm New Password</StyledText>
                    <StyledTextInput
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700 mb-4"
                        secureTextEntry
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                    />

                    <StyledTouchableOpacity
                        onPress={handleChangePassword}
                        className="bg-blue-600 p-3 rounded-lg items-center"
                    >
                        <StyledText className="text-white font-bold">Update Password</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>
            </StyledScrollView>
        </StyledView>
    );
}
