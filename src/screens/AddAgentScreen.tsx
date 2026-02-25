import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Share, Alert, Platform } from 'react-native';
import { api, API_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Monitor, Terminal, Copy, Share2, Shield, Info, Smartphone, Laptop, Server, ChevronRight } from 'lucide-react-native';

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
            Alert.alert('Access Denied', 'You do not have permission to view this screen.');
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
                console.error('Failed to fetch API Key', e);
            } finally {
                setLoadingKey(false);
            }
        };
        fetchKey();
    }, [user, navigation]);

    const getCommand = () => {
        if (!apiKey) return 'Initializing secure connection...';
        const baseUrl = API_URL.replace(/\/$/, '');

        switch (selectedOS) {
            case 'windows':
                return `iex ((New-Object System.Net.WebClient).DownloadString('${baseUrl}/api/downloads/script?key=${apiKey}'))`;
            case 'linux':
                return `curl -L '${baseUrl}/api/downloads/public/agent?key=${apiKey}&os=linux&payload=false' | sudo bash`;
            case 'mac':
                return `curl -L '${baseUrl}/api/downloads/public/agent?key=${apiKey}&os=mac&payload=false' | sudo bash`;
            default:
                return '';
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: getCommand(),
                title: `Secure Enrollment: ${selectedOS.toUpperCase()} Agent`,
            });
        } catch (error) {
            console.error(error);
        }
    };

    const OSTab = ({ os, label, Icon }: { os: 'linux' | 'windows' | 'mac', label: string, Icon: any }) => (
        <StyledTouchableOpacity
            onPress={() => setSelectedOS(os)}
            className={`flex-1 p-4 items-center rounded-2xl border ${selectedOS === os ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-500/20' : 'bg-slate-900 border-slate-800'}`}
        >
            <Icon size={24} color={selectedOS === os ? '#fff' : '#475569'} />
            <StyledText className={`font-black text-[10px] mt-2 uppercase tracking-widest ${selectedOS === os ? 'text-white' : 'text-gray-500'}`}>{label}</StyledText>
        </StyledTouchableOpacity>
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-md">
                <StyledTouchableOpacity onPress={() => navigation.goBack()} className="bg-slate-800 p-2 rounded-full px-4 border border-slate-700">
                    <StyledText className="text-gray-400 font-bold text-xs uppercase tracking-tighter">Close</StyledText>
                </StyledTouchableOpacity>
                <StyledView className="items-center">
                    <StyledText className="text-xl font-black text-white">Enroll Endpoint</StyledText>
                    <StyledView className="flex-row items-center mt-0.5">
                        <StyledView className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                        <StyledText className="text-gray-500 text-[9px] font-black uppercase tracking-widest">Secure Gateway Active</StyledText>
                    </StyledView>
                </StyledView>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>
                <StyledView className="bg-blue-900/10 p-5 rounded-2xl border border-blue-500/20 mb-8 flex-row items-start">
                    <Info size={20} color="#3b82f6" style={{ marginTop: 2, marginRight: 12 }} />
                    <StyledView className="flex-1">
                        <StyledText className="text-blue-100 font-bold text-sm mb-1">Fast Enrollment</StyledText>
                        <StyledText className="text-blue-300 text-xs leading-5">
                            Select the target OS and run the generated command in a privileged terminal. The agent will automatically connect to your tenant.
                        </StyledText>
                    </StyledView>
                </StyledView>

                {/* OS Selection Grid */}
                <StyledView className="flex-row gap-3 mb-8">
                    <OSTab os="linux" label="Linux" Icon={Server} />
                    <OSTab os="windows" label="Windows" Icon={Laptop} />
                    <OSTab os="mac" label="macOS" Icon={Terminal} />
                </StyledView>

                {/* Premium Terminal UI */}
                <StyledView className="bg-[#0f172a] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden mb-8">
                    <StyledView className="bg-slate-900 px-4 py-2.5 flex-row items-center justify-between border-b border-slate-800">
                        <StyledView className="flex-row gap-1.5">
                            <StyledView className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
                            <StyledView className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
                            <StyledView className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
                        </StyledView>
                        <StyledView className="flex-row items-center">
                            <Terminal size={12} color="#64748b" style={{ marginRight: 6 }} />
                            <StyledText className="text-gray-500 text-[9px] font-black uppercase tracking-widest">
                                {selectedOS === 'windows' ? 'PowerShell' : 'bash / zsh'}
                            </StyledText>
                        </StyledView>
                    </StyledView>

                    <StyledView className="p-5">
                        {loadingKey ? (
                            <StyledView className="py-8 items-center">
                                <ActivityIndicator size="small" color="#3b82f6" />
                                <StyledText className="text-gray-600 text-[10px] uppercase font-black tracking-widest mt-4 animate-pulse">Generating Secure Payload...</StyledText>
                            </StyledView>
                        ) : (
                            <StyledView>
                                <StyledText className="text-green-400 font-mono text-xs leading-6 selection:bg-green-500/30">
                                    <StyledText className="text-slate-600 mr-2">$</StyledText>
                                    {getCommand()}
                                </StyledText>
                            </StyledView>
                        )}
                    </StyledView>

                    {!loadingKey && (
                        <StyledTouchableOpacity
                            onPress={handleShare}
                            className="bg-slate-800/80 p-3 flex-row items-center justify-center border-t border-slate-800 active:bg-slate-700"
                        >
                            <Copy size={14} color="#3b82f6" style={{ marginRight: 8 }} />
                            <StyledText className="text-blue-400 font-black text-[10px] uppercase tracking-widest">Copy to Clipboard</StyledText>
                        </StyledTouchableOpacity>
                    )}
                </StyledView>

                <StyledTouchableOpacity
                    className="bg-blue-600 p-5 rounded-2xl items-center flex-row justify-center shadow-2xl shadow-blue-500/40 active:scale-[0.98]"
                    onPress={handleShare}
                    disabled={loadingKey}
                >
                    <Share2 size={20} color="#fff" />
                    <StyledText className="text-white font-black text-lg ml-3 uppercase tracking-tighter">Share Command</StyledText>
                </StyledTouchableOpacity>

                {/* Tenant Context */}
                <StyledView className="mt-10 p-5 bg-slate-900/50 rounded-2xl border border-slate-800 items-center">
                    <Shield size={24} color="#1e293b" />
                    <StyledText className="text-gray-600 text-[10px] font-black uppercase tracking-[3px] mt-4 mb-2">Authenticated Tenant ID</StyledText>
                    <StyledView className="bg-black/40 px-4 py-2 rounded-lg border border-slate-800">
                        <StyledText className="text-gray-500 font-mono text-xs">
                            {apiKey ? `${apiKey.substring(0, 12)}••••••••••••` : '••••••••••••••••'}
                        </StyledText>
                    </StyledView>
                    <StyledText className="text-gray-700 text-[9px] mt-4 text-center italic">
                        By deploying this agent, you agree to the Monitorix security compliance framework.
                    </StyledText>
                </StyledView>

                <StyledView className="h-20" />
            </StyledScrollView>
        </StyledView>
    );
}
