import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function AgentsScreen() {
    const [agents, setAgents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation<any>();

    const fetchAgents = async () => {
        try {
            const res = await api.get('/api/status');
            if (res.data) {
                // Normalize and sort
                const data = res.data.map((a: any) => ({
                    ...a,
                    status: a.status || a.Status || 'Unknown',
                    cpuUsage: a.cpuUsage ?? a.CpuUsage ?? 0,
                    agentId: a.agentId || a.AgentId || 'Unknown',
                    hostname: a.hostname || a.Hostname || 'Unknown',
                })).sort((a: any, b: any) => (a.status === 'Online' ? -1 : 1));
                setAgents(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchAgents();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchAgents();
    };

    return (
        <StyledView className="flex-1 bg-slate-900">
            <StyledView className="p-4 border-b border-gray-800 flex-row items-center justify-between mt-8">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Agents</StyledText>
                <StyledTouchableOpacity onPress={() => navigation.navigate('AddAgent')}>
                    <StyledText className="text-purple-400 font-bold text-2xl">+</StyledText>
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3, 4].map(i => (
                            <StyledView key={i} className="bg-slate-800 p-4 rounded-xl mb-4 border border-slate-700">
                                <Skeleton height={24} width="60%" className="mb-2" />
                                <Skeleton height={12} width="40%" className="mb-4" />
                                <StyledView className="flex-row gap-4 mb-3">
                                    <Skeleton height={40} className="flex-1" />
                                    <Skeleton height={40} className="flex-1" />
                                </StyledView>
                            </StyledView>
                        ))}
                    </StyledView>
                ) : agents.map(agent => (
                    <StyledView key={agent.agentId} className="bg-slate-800 p-4 rounded-xl mb-4 border border-slate-700">
                        <StyledView className="flex-row justify-between items-center mb-2">
                            <StyledText className="text-white font-bold text-lg">{agent.hostname}</StyledText>
                            <StyledView className={`px-2 py-1 rounded ${agent.status === 'Online' ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
                                <StyledText className={`text-xs font-bold ${agent.status === 'Online' ? 'text-green-400' : 'text-red-400'}`}>
                                    {agent.status.toUpperCase()}
                                </StyledText>
                            </StyledView>
                        </StyledView>
                        <StyledText className="text-gray-400 text-xs mb-3">ID: {agent.agentId}</StyledText>

                        <StyledView className="flex-row gap-4 mb-3">
                            <StyledView className="bg-slate-900 p-2 rounded flex-1">
                                <StyledText className="text-gray-500 text-xs">CPU</StyledText>
                                <StyledText className="text-white font-bold">{agent.cpuUsage.toFixed(1)}%</StyledText>
                            </StyledView>
                            <StyledView className="bg-slate-900 p-2 rounded flex-1">
                                <StyledText className="text-gray-500 text-xs">MEMORY</StyledText>
                                <StyledText className="text-white font-bold">{(agent.memoryUsage || 0).toFixed(0)} MB</StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledView className="flex-row gap-2 justify-end">
                            <StyledTouchableOpacity
                                className="bg-blue-600 px-3 py-2 rounded"
                                onPress={() => navigation.navigate('AgentDetail', { agentId: agent.agentId, hostname: agent.hostname, tab: 'logs' })}
                            >
                                <StyledText className="text-white text-xs font-bold">View Logs</StyledText>
                            </StyledTouchableOpacity>
                            <StyledTouchableOpacity
                                className="bg-purple-600 px-3 py-2 rounded"
                                onPress={() => navigation.navigate('AgentDetail', { agentId: agent.agentId, hostname: agent.hostname, tab: 'monitor' })}
                            >
                                <StyledText className="text-white text-xs font-bold">Monitor</StyledText>
                            </StyledTouchableOpacity>
                        </StyledView>
                    </StyledView>
                ))}
                {!loading && agents.length === 0 && (
                    <StyledText className="text-gray-500 text-center mt-10">No agents found.</StyledText>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
