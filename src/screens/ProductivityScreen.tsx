import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { Brain, Monitor, Coffee, Clock, Activity } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function ProductivityScreen() {
    const navigation = useNavigation();
    const [agents, setAgents] = useState<any[]>([]);
    const [selectedAgentId, setSelectedAgentId] = useState<string>("");
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const fetchAgents = async () => {
        try {
            const res = await api.get('/api/status');
            if (res.data) {
                setAgents(res.data);
                if (res.data.length > 0 && !selectedAgentId) {
                    setSelectedAgentId(res.data[0].agentId);
                }
            }
        } catch (e) { console.error(e); }
    };

    const fetchProductivity = async () => {
        if (!selectedAgentId) return;
        setLoading(true);
        try {
            const res = await api.get(`/api/productivity/summary/${selectedAgentId}`);
            if (res.data) setData(res.data);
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
        fetchProductivity();
    }, [selectedAgentId]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchProductivity();
    };

    const formatTime = (sec: number) => {
        if (!sec) return "0h 0m";
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        return `${h}h ${m}m`;
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Employee Pulse</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Agent Selector */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {agents.map((agent) => (
                        <StyledTouchableOpacity
                            key={agent.agentId}
                            onPress={() => setSelectedAgentId(agent.agentId)}
                            className={`px-4 py-2 rounded-full mr-2 border ${selectedAgentId === agent.agentId ? 'bg-blue-600 border-blue-500' : 'bg-slate-800 border-slate-700'}`}
                        >
                            <StyledText className={`text-xs font-bold ${selectedAgentId === agent.agentId ? 'text-white' : 'text-gray-400'}`}>
                                {agent.agentId}
                            </StyledText>
                        </StyledTouchableOpacity>
                    ))}
                    {agents.length === 0 && <StyledText className="text-gray-500 italic">No agents found</StyledText>}
                </StyledScrollView>
            </StyledView>

            <StyledScrollView
                className="flex-1 p-4"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading ? (
                    <StyledText className="text-center text-gray-500 mt-10">Analyzing metrics...</StyledText>
                ) : data ? (
                    <>
                        {/* Score Card */}
                        <StyledView className="bg-slate-900 p-6 rounded-xl border border-slate-800 mb-4 items-center relative overflow-hidden">
                            <StyledView className="absolute top-2 right-2 opacity-10">
                                <Brain size={80} color="#a855f7" />
                            </StyledView>
                            <StyledText className="text-gray-400 text-xs font-bold uppercase mb-2">Productivity Score</StyledText>
                            <StyledText className={`text-5xl font-bold ${data.score >= 70 ? 'text-green-400' : data.score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                                {data.score}%
                            </StyledText>
                            <StyledText className="text-gray-500 text-xs mt-2">Efficiency Rating</StyledText>
                        </StyledView>

                        {/* Stats Grid */}
                        <StyledView className="flex-row gap-4 mb-6">
                            <StyledView className="flex-1 bg-slate-900 p-4 rounded-xl border border-slate-800">
                                <StyledView className="flex-row justify-between mb-2">
                                    <StyledText className="text-gray-400 text-xs font-bold uppercase">Work Time</StyledText>
                                    <Monitor size={16} color="#4ade80" />
                                </StyledView>
                                <StyledText className="text-2xl font-bold text-white">{formatTime(data.breakdown?.productive)}</StyledText>
                            </StyledView>

                            <StyledView className="flex-1 bg-slate-900 p-4 rounded-xl border border-slate-800">
                                <StyledView className="flex-row justify-between mb-2">
                                    <StyledText className="text-gray-400 text-xs font-bold uppercase">Distractions</StyledText>
                                    <Coffee size={16} color="#f87171" />
                                </StyledView>
                                <StyledText className="text-2xl font-bold text-white">{formatTime(data.breakdown?.unproductive)}</StyledText>
                            </StyledView>
                        </StyledView>

                        {/* Top Apps */}
                        <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-8">
                            <StyledView className="flex-row items-center mb-4">
                                <Activity size={20} color="#60a5fa" style={{ marginRight: 8 }} />
                                <StyledText className="text-white font-bold text-lg">Top Applications</StyledText>
                            </StyledView>

                            {data.topApps?.map((app: any, index: number) => {
                                const percentage = (app.duration / data.totalSeconds) * 100;
                                return (
                                    <StyledView key={index} className="mb-4 last:mb-0">
                                        <StyledView className="flex-row justify-between mb-1">
                                            <StyledText className="text-white font-medium">{app.name}</StyledText>
                                            <StyledText className="text-gray-400 text-xs">{formatTime(app.duration)}</StyledText>
                                        </StyledView>

                                        <StyledView className="flex-row items-center gap-2">
                                            <StyledView className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                                                <StyledView
                                                    className={`h-full rounded-full ${app.category === 'Productive' ? 'bg-green-500' : app.category === 'Unproductive' ? 'bg-red-500' : 'bg-yellow-500'}`}
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </StyledView>
                                            <StyledText className={`text-[10px] w-16 text-right font-bold ${app.category === 'Productive' ? 'text-green-400' : app.category === 'Unproductive' ? 'text-red-400' : 'text-yellow-400'}`}>
                                                {app.category}
                                            </StyledText>
                                        </StyledView>
                                    </StyledView>
                                );
                            })}
                        </StyledView>
                    </>
                ) : (
                    <StyledView className="items-center justify-center py-20">
                        <StyledText className="text-gray-500">No data available for this agent.</StyledText>
                    </StyledView>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
