import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Modal, ActivityIndicator } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { Brain, Monitor, Coffee, Clock, Activity, ChevronDown, User, BarChart3, TrendingUp } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface Agent {
    agentId: string;
    hostname: string;
}

export default function ProductivityScreen() {
    const navigation = useNavigation();
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showAgentPicker, setShowAgentPicker] = useState(false);

    const fetchAgents = async () => {
        try {
            const res = await api.get('/api/status');
            if (res.data) {
                const agentList = res.data.map((a: any) => ({
                    agentId: a.agentId || a.AgentId,
                    hostname: a.hostname || a.Hostname || 'Unknown'
                }));
                setAgents(agentList);
                if (agentList.length > 0 && !selectedAgent) {
                    setSelectedAgent(agentList[0]);
                }
            }
        } catch (e) { console.error(e); }
    };

    const fetchProductivity = async () => {
        if (!selectedAgent) return;
        setLoading(true);
        try {
            const res = await api.get(`/api/productivity/summary/${selectedAgent.agentId}`);
            if (res.data) { setData(res.data); }
        } catch (e) {
            console.error(e);
            setData(null);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchAgents();
    }, []);

    useEffect(() => {
        if (selectedAgent) {
            fetchProductivity();
        }
    }, [selectedAgent]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchAgents();
        fetchProductivity();
    };

    const formatTime = (sec: number) => {
        if (!sec) return '0h 0m';
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        return `${h}h ${m}m`;
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-lg">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Employee Pulse</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Agent Selector (Standardized) */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledTouchableOpacity
                    onPress={() => setShowAgentPicker(true)}
                    className="flex-row items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700"
                >
                    <StyledView className="flex-row items-center">
                        <User size={16} color="#94a3b8" style={{ marginRight: 10 }} />
                        <StyledText className="text-white font-bold text-sm">
                            {selectedAgent ? selectedAgent.hostname : 'Select Agent'}
                        </StyledText>
                    </StyledView>
                    <ChevronDown size={16} color="#94a3b8" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                className="flex-1 p-4"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledView>
                        {/* Score Card Skeleton */}
                        <StyledView className="bg-slate-900 p-8 rounded-2xl border border-slate-800 mb-6 items-center">
                            <Skeleton width={60} height={10} className="mb-4" />
                            <Skeleton width={120} height={60} borderRadius={12} />
                            <Skeleton width={80} height={10} className="mt-4" />
                        </StyledView>

                        {/* Stats Grid Skeleton */}
                        <StyledView className="flex-row gap-4 mb-6">
                            <StyledView className="flex-1 bg-slate-900 p-5 rounded-2xl border border-slate-800">
                                <Skeleton width="40%" height={10} className="mb-4" />
                                <Skeleton width="70%" height={24} />
                            </StyledView>
                            <StyledView className="flex-1 bg-slate-900 p-5 rounded-2xl border border-slate-800">
                                <Skeleton width="40%" height={10} className="mb-4" />
                                <Skeleton width="70%" height={24} />
                            </StyledView>
                        </StyledView>

                        {/* List Skeleton */}
                        <StyledView className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
                            <Skeleton width="50%" height={16} className="mb-6" />
                            {[1, 2, 3].map(i => (
                                <StyledView key={i} className="mb-6">
                                    <StyledView className="flex-row justify-between mb-2">
                                        <Skeleton width="40%" height={12} />
                                        <Skeleton width="20%" height={12} />
                                    </StyledView>
                                    <Skeleton width="100%" height={8} borderRadius={4} />
                                </StyledView>
                            ))}
                        </StyledView>
                    </StyledView>
                ) : data ? (
                    <>
                        {/* Score Card */}
                        <StyledView className="bg-slate-900 p-8 rounded-2xl border border-slate-800 mb-6 items-center relative overflow-hidden shadow-2xl">
                            <StyledView className="absolute top-2 right-2 opacity-10">
                                <Brain size={100} color="#a855f7" />
                            </StyledView>
                            <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-4">Productivity Score</StyledText>
                            <StyledView className="items-center">
                                <StyledText className={`text-6xl font-black ${data.score >= 70 ? 'text-green-400' : data.score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                                    {data.score}%
                                </StyledText>
                                <StyledView className={`mt-2 px-3 py-1 rounded-full ${data.score >= 70 ? 'bg-green-900/40' : data.score >= 40 ? 'bg-yellow-900/40' : 'bg-red-900/40'}`}>
                                    <StyledText className={`text-[10px] font-bold uppercase ${data.score >= 70 ? 'text-green-400' : data.score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                                        {data.score >= 70 ? 'Optimal' : data.score >= 40 ? 'Average' : 'Low Efficiency'}
                                    </StyledText>
                                </StyledView>
                            </StyledView>
                        </StyledView>

                        {/* Stats Grid */}
                        <StyledView className="flex-row gap-4 mb-6">
                            <StyledView className="flex-1 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-lg">
                                <StyledView className="flex-row justify-between mb-3">
                                    <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">Work Time</StyledText>
                                    <Monitor size={16} color="#4ade80" />
                                </StyledView>
                                <StyledText className="text-2xl font-bold text-white mb-1">{formatTime(data.breakdown?.productive)}</StyledText>
                                <StyledView className="flex-row items-center">
                                    <TrendingUp size={10} color="#4ade80" />
                                    <StyledText className="text-green-500 text-[8px] font-bold ml-1">+12% vs last week</StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="flex-1 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-lg">
                                <StyledView className="flex-row justify-between mb-3">
                                    <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">Leisure</StyledText>
                                    <Coffee size={16} color="#f87171" />
                                </StyledView>
                                <StyledText className="text-2xl font-bold text-white mb-1">{formatTime(data.breakdown?.unproductive)}</StyledText>
                                <StyledText className="text-gray-600 text-[8px] font-bold italic">Browsing & Socials</StyledText>
                            </StyledView>
                        </StyledView>

                        {/* Top Apps */}
                        <StyledView className="bg-slate-900 p-6 rounded-2xl border border-slate-800 mb-8 shadow-xl">
                            <StyledView className="flex-row items-center mb-6">
                                <BarChart3 size={20} color="#3b82f6" style={{ marginRight: 8 }} />
                                <StyledText className="text-white font-bold text-lg">Application Analysis</StyledText>
                            </StyledView>

                            {data.topApps?.map((app: any, index: number) => {
                                const percentage = (app.duration / data.totalSeconds) * 100;
                                return (
                                    <StyledView key={index} className="mb-5 last:mb-0">
                                        <StyledView className="flex-row justify-between mb-2">
                                            <StyledText className="text-white font-bold text-sm">{app.name}</StyledText>
                                            <StyledText className="text-gray-400 font-mono text-xs">{formatTime(app.duration)}</StyledText>
                                        </StyledView>

                                        <StyledView className="flex-row items-center gap-3">
                                            <StyledView className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                                                <StyledView
                                                    className={`h-full rounded-full ${app.category === 'Productive' ? 'bg-blue-500' : app.category === 'Unproductive' ? 'bg-red-500' : 'bg-slate-500'}`}
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </StyledView>
                                            <StyledView className={`px-2 py-0.5 rounded ${app.category === 'Productive' ? 'bg-blue-900/40' : app.category === 'Unproductive' ? 'bg-red-900/40' : 'bg-slate-800'}`}>
                                                <StyledText className={`text-[8px] font-black uppercase ${app.category === 'Productive' ? 'text-blue-400' : app.category === 'Unproductive' ? 'text-red-400' : 'text-gray-500'}`}>
                                                    {app.category}
                                                </StyledText>
                                            </StyledView>
                                        </StyledView>
                                    </StyledView>
                                );
                            })}
                        </StyledView>
                    </>
                ) : (
                    <StyledView className="items-center justify-center py-20 border border-dashed border-slate-800 rounded-3xl mt-10">
                        <Monitor size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4 text-center px-10">No productivity data captured yet for {selectedAgent?.hostname}.</StyledText>
                    </StyledView>
                )}
                <StyledView className="h-20" />
            </StyledScrollView>

            {/* Agent Picker Modal */}
            <Modal visible={showAgentPicker} transparent animationType="slide">
                <StyledView className="flex-1 justify-end bg-black/60">
                    <StyledView className="bg-slate-900 rounded-t-3xl p-6 border-t border-slate-800">
                        <StyledView className="flex-row justify-between items-center mb-6">
                            <StyledText className="text-xl font-bold text-white">Focus Target</StyledText>
                            <StyledTouchableOpacity onPress={() => setShowAgentPicker(false)}>
                                <StyledText className="text-blue-400 font-bold">Done</StyledText>
                            </StyledTouchableOpacity>
                        </StyledView>
                        <StyledScrollView className="max-h-96">
                            {agents.map(a => (
                                <StyledTouchableOpacity
                                    key={a.agentId}
                                    onPress={() => {
                                        setSelectedAgent(a);
                                        setShowAgentPicker(false);
                                    }}
                                    className={`p-4 rounded-xl mb-2 flex-row items-center border ${selectedAgent?.agentId === a.agentId ? 'bg-blue-900/40 border-blue-500 shadow-blue-500/20' : 'bg-slate-800 border-slate-700'}`}
                                >
                                    <StyledView className={`w-3 h-3 rounded-full mr-3 ${selectedAgent?.agentId === a.agentId ? 'bg-blue-400' : 'bg-slate-600'}`} />
                                    <StyledText className={`text-base font-bold ${selectedAgent?.agentId === a.agentId ? 'text-white' : 'text-gray-400'}`}>
                                        {a.hostname}
                                    </StyledText>
                                </StyledTouchableOpacity>
                            ))}
                        </StyledScrollView>
                    </StyledView>
                </StyledView>
            </Modal>
        </StyledView>
    );
}
