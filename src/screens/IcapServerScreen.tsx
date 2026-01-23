import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Switch, Alert } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Share2, Activity, ShieldCheck, Globe, RefreshCcw, Info, Terminal } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function IcapServerScreen() {
    const navigation = useNavigation<any>();

    // Simulated Stats (Matches web implementation)
    const [stats, setStats] = useState({
        activeConnections: 0,
        totalRequests: 1245,
        blockedRequests: 42,
        uptime: "2d 4h 12m"
    });

    const refreshStats = () => {
        setStats(prev => ({
            ...prev,
            activeConnections: Math.floor(Math.random() * 5),
            totalRequests: prev.totalRequests + Math.floor(Math.random() * 10),
            blockedRequests: prev.blockedRequests + (Math.random() > 0.8 ? 1 : 0)
        }));
    };

    useEffect(() => {
        const interval = setInterval(refreshStats, 3000);
        return () => clearInterval(interval);
    }, []);

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">ICAP Server</StyledText>
                <StyledTouchableOpacity onPress={refreshStats}>
                    <RefreshCcw size={20} color="#22c55e" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 16 }}>
                {/* Intro */}
                <StyledView className="mb-6">
                    <StyledText className="text-gray-400 text-sm">
                        Web Proxy Integration (Squid/Bluecoat) via ICAP Protocol. Listening on Port 1344.
                    </StyledText>
                </StyledView>

                {/* Stats Grid */}
                <StyledView className="flex-row flex-wrap justify-between">
                    <StatCard
                        title="Active Conns"
                        value={stats.activeConnections.toString()}
                        icon={<Activity size={18} color="#3b82f6" />}
                        color="text-blue-400"
                    />
                    <StatCard
                        title="Total Requests"
                        value={stats.totalRequests.toString()}
                        icon={<Globe size={18} color="#a855f7" />}
                        color="text-purple-400"
                    />
                    <StatCard
                        title="Blocked Content"
                        value={stats.blockedRequests.toString()}
                        icon={<ShieldCheck size={18} color="#ef4444" />}
                        color="text-red-400"
                    />
                    <StatCard
                        title="Service Uptime"
                        value={stats.uptime}
                        icon={<Share2 size={18} color="#22c55e" />}
                        color="text-green-400"
                    />
                </StyledView>

                {/* Configuration Guide */}
                <StyledView className="mt-8 bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl">
                    <StyledView className="flex-row items-center mb-4">
                        <Terminal size={20} color="#94a3b8" />
                        <StyledText className="text-white font-bold ml-2 text-lg">Squid Integration</StyledText>
                    </StyledView>

                    <StyledText className="text-gray-400 text-xs mb-4 leading-5">
                        Add the following to your <StyledText className="text-blue-400">squid.conf</StyledText> to enable content inspection:
                    </StyledText>

                    <StyledView className="bg-black p-4 rounded-xl border border-slate-800">
                        <StyledText className="text-green-500 font-mono text-[10px] leading-5">
                            icap_enable on{"\n"}
                            icap_service service_req reqmod_precache icap://localhost:1344/reqmod{"\n"}
                            icap_service service_resp respmod_precache icap://localhost:1344/respmod{"\n"}
                            adaptation_access service_req allow all{"\n"}
                            adaptation_access service_resp allow all
                        </StyledText>
                    </StyledView>

                    <StyledView className="mt-6 flex-row items-start bg-blue-900/20 p-3 rounded-lg border border-blue-500/20">
                        <Info size={16} color="#3b82f6" />
                        <StyledText className="text-blue-300 text-[10px] ml-2 leading-4 flex-1">
                            Ensure firewall permits traffic on Port 1344. ICAP services are currently hosted on-premise only.
                        </StyledText>
                    </StyledView>
                </StyledView>

                <StyledView className="h-10" />
            </StyledScrollView>
        </StyledView>
    );
}

function StatCard({ title, value, icon, color }: any) {
    return (
        <StyledView className="w-[48%] bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4 shadow-sm">
            <StyledView className="flex-row items-center mb-2">
                {icon}
                <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider ml-1">{title}</StyledText>
            </StyledView>
            <StyledText className={`text-2xl font-bold ${color}`}>{value}</StyledText>
        </StyledView>
    );
}
