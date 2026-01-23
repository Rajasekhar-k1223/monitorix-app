import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Share, Alert, Platform } from 'react-native';
import { api, API_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function AddAgentScreen() {
    const navigation = useNavigation();
    const [loadingKey, setLoadingKey] = useState(true);
    const [apiKey, setApiKey] = useState<string | null>(null);
    const [selectedOS, setSelectedOS] = useState<'linux' | 'windows' | 'mac'>('linux');

    const { user } = useAuth();

    useEffect(() => {
        // Security check
        if (!['SuperAdmin', 'TenantAdmin'].includes(user?.role || '')) {
            Alert.alert("Access Denied", "You do not have permission to view this screen.");
            navigation.goBack();
            return;
        }

        const fetchKey = async () => {
            try {
                const res = await api.get('/api/tenants/api-key');
                if (res.data && res.data.apiKey) {
                    setApiKey(res.data.apiKey);
                }
            } catch (e) {
                console.error("Failed to fetch API Key", e);
            } finally {
                setLoadingKey(false);
            }
        };
        fetchKey();
    }, [user, navigation]);

    const getCommand = () => {
        if (!apiKey) return "Loading...";
        const baseUrl = API_URL.replace(/\/$/, "");

        switch (selectedOS) {
            case 'windows':
                return `iex ((New-Object System.Net.WebClient).DownloadString('${baseUrl}/api/downloads/script?key=${apiKey}'))`;
            case 'linux':
                return `curl -L '${baseUrl}/api/downloads/public/agent?key=${apiKey}&os=linux&payload=false' | sudo bash`;
            case 'mac':
                return `curl -L '${baseUrl}/api/downloads/public/agent?key=${apiKey}&os=mac&payload=false' | sudo bash`;
            default:
                return "";
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: getCommand(),
                title: `Install WatchSec Agent on ${selectedOS}`
            });
        } catch (error) {
            console.error(error);
        }
    };

    const OSTab = ({ os, label }: { os: 'linux' | 'windows' | 'mac', label: string }) => (
        <StyledTouchableOpacity
            onPress={() => setSelectedOS(os)}
            className={`flex-1 p-3 items-center border-b-2 ${selectedOS === os ? 'border-purple-500' : 'border-transparent'}`}
        >
            <StyledText className={`font-bold ${selectedOS === os ? 'text-purple-400' : 'text-gray-500'}`}>{label}</StyledText>
        </StyledTouchableOpacity>
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">Close</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Add Agent</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 16 }}>
                <StyledText className="text-gray-400 text-sm mb-6 text-center">
                    Run the following command on the target device to install the agent.
                </StyledText>

                <StyledView className="flex-row mb-6 border-b border-slate-800">
                    <OSTab os="linux" label="Linux" />
                    <OSTab os="windows" label="Windows" />
                    <OSTab os="mac" label="macOS" />
                </StyledView>

                {loadingKey ? (
                    <ActivityIndicator size="large" color="#a855f7" />
                ) : (
                    <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-700 mb-6">
                        <StyledText className="text-green-400 font-mono text-xs leading-5">
                            {getCommand()}
                        </StyledText>
                    </StyledView>
                )}

                <StyledTouchableOpacity
                    className="bg-purple-600 p-4 rounded-xl items-center"
                    onPress={handleShare}
                >
                    <StyledText className="text-white font-bold text-lg">Share Command</StyledText>
                </StyledTouchableOpacity>

                <StyledText className="text-gray-500 text-xs text-center mt-4">
                    Tenant Key: {apiKey ? `${apiKey.substring(0, 8)}...` : '...'}
                </StyledText>

            </StyledScrollView>
        </StyledView>
    );
}
