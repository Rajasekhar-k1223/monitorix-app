import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator, Modal } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Image, Search, AlertTriangle, CheckCircle, Clock, ShieldAlert, Cpu, User, ChevronDown, X } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface OCRLog {
    id: string;
    agentId: string;
    screenshotId: string;
    extractedText: string;
    confidence: number;
    sensitiveKeywordsFound: string[];
    timestamp: string;
}

interface Agent {
    agentId: string;
    hostname: string;
}

export default function ImageRecognitionScreen() {
    const [logs, setLogs] = useState<OCRLog[]>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showAgentPicker, setShowAgentPicker] = useState(false);
    const navigation = useNavigation<any>();

    const fetchAgents = async () => {
        setLoading(true);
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
        } catch (e) {
            console.error('Failed to fetch agents', e);
        } finally {
            setLoading(false);
        }
    };

    const fetchLogs = async (agentId?: string) => {
        setLoadingLogs(true);
        try {
            const url = agentId ? `/api/ocr?agent_id=${agentId}` : '/api/ocr';
            const res = await api.get(url);
            setLogs(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load OCR logs.');
        } finally {
            setLoadingLogs(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchAgents();
    }, []);

    useEffect(() => {
        if (selectedAgent) {
            fetchLogs(selectedAgent.agentId);
        }
    }, [selectedAgent]);

    const onRefresh = () => {
        if (selectedAgent) {
            setRefreshing(true);
            fetchLogs(selectedAgent.agentId);
        } else {
            setRefreshing(true);
            fetchLogs();
        }
    };

    const triggerSimulation = async () => {
        if (!selectedAgent) {
            Alert.alert('Select Agent', 'Please select an agent to simulate OCR.');
            return;
        }
        try {
            // Updated simulation endpoint to use selected agent
            await api.post(`/api/ocr/process/real?agentId=${selectedAgent.agentId}&screenshot_id=simulated-screen-123`);
            onRefresh();
        } catch (e) {
            Alert.alert('Info', 'Simulation triggered (Note: Requires real image file on backend to complete).');
            onRefresh();
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-md">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Visual Analysis</StyledText>
                <StyledTouchableOpacity onPress={triggerSimulation} className="bg-purple-900/30 p-2 rounded-lg border border-purple-500/20">
                    <ShieldAlert size={18} color="#a855f7" />
                </StyledTouchableOpacity>
            </StyledView>

            {/* Agent Selector */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800 shadow-sm">
                <StyledTouchableOpacity
                    onPress={() => setShowAgentPicker(true)}
                    className="flex-row items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700"
                >
                    <StyledView className="flex-row items-center">
                        <User size={16} color="#94a3b8" style={{ marginRight: 10 }} />
                        <StyledText className="text-white font-bold text-sm">
                            {selectedAgent ? selectedAgent.hostname : 'All Agents'}
                        </StyledText>
                    </StyledView>
                    <ChevronDown size={16} color="#94a3b8" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Overview Stats */}
                <StyledView className="flex-row justify-between mb-6 gap-3">
                    <StyledView className="flex-1 bg-slate-900 p-4 rounded-2xl border border-slate-800 items-center shadow-lg">
                        <StyledText className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Total Scans</StyledText>
                        <StyledText className="text-white font-black text-2xl">{loadingLogs && !refreshing ? '-' : logs.length}</StyledText>
                    </StyledView>
                    <StyledView className="flex-1 bg-slate-900 p-4 rounded-2xl border border-slate-800 items-center shadow-lg">
                        <StyledText className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Threats Found</StyledText>
                        <StyledText className="text-red-400 font-black text-2xl">{loadingLogs && !refreshing ? '-' : logs.filter(l => l.sensitiveKeywordsFound.length > 0).length}</StyledText>
                    </StyledView>
                </StyledView>

                {loadingLogs && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3].map(i => (
                            <StyledView
                                key={i}
                                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-4"
                            >
                                <StyledView className="flex-row justify-between mb-4">
                                    <StyledView>
                                        <Skeleton width={80} height={10} className="mb-2" />
                                        <Skeleton width={120} height={10} />
                                    </StyledView>
                                    <Skeleton width={60} height={20} borderRadius={10} />
                                </StyledView>
                                <Skeleton width="100%" height={60} borderRadius={12} className="mb-4" />
                                <StyledView className="flex-row items-center justify-between">
                                    <Skeleton width="40%" height={6} />
                                    <Skeleton width={20} height={20} borderRadius={10} />
                                </StyledView>
                            </StyledView>
                        ))}
                    </StyledView>
                ) : logs.length === 0 ? (
                    <StyledView className="py-20 items-center border border-dashed border-slate-800 rounded-3xl mt-4">
                        <Image size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4 font-bold">No OCR analysis logs found.</StyledText>
                        <StyledText className="text-gray-600 text-xs mt-2 text-center px-10">
                            OCR analysis for {selectedAgent?.hostname || 'all agents'} will appear here. No sensitive text detected recently.
                        </StyledText>
                    </StyledView>
                ) : (
                    logs.map((log) => (
                        <StyledView
                            key={log.id}
                            className={`bg-slate-900 border rounded-2xl p-5 mb-5 shadow-xl ${log.sensitiveKeywordsFound.length > 0 ? 'border-red-900/50' : 'border-slate-800'}`}
                        >
                            <StyledView className="flex-row justify-between items-start mb-4">
                                <StyledView>
                                    <StyledView className="flex-row items-center mb-1">
                                        <Cpu size={12} color="#94a3b8" style={{ marginRight: 6 }} />
                                        <StyledText className="text-blue-400 font-black text-[10px] uppercase tracking-tighter">{log.agentId}</StyledText>
                                    </StyledView>
                                    <StyledView className="flex-row items-center">
                                        <Clock size={10} color="#475569" style={{ marginRight: 5 }} />
                                        <StyledText className="text-gray-500 text-[10px] font-bold">{new Date(log.timestamp).toLocaleString()}</StyledText>
                                    </StyledView>
                                </StyledView>
                                <StyledView className={`px-3 py-1 rounded-full border ${log.sensitiveKeywordsFound.length > 0 ? 'bg-red-900/40 border-red-500/30' : 'bg-green-900/40 border-green-500/30'}`}>
                                    <StyledText className={`text-[10px] font-black uppercase tracking-tighter ${log.sensitiveKeywordsFound.length > 0 ? 'text-red-400' : 'text-green-400'}`}>
                                        {log.sensitiveKeywordsFound.length > 0 ? 'High Risk' : 'Secure Content'}
                                    </StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="bg-black/40 p-4 rounded-xl border border-slate-800/40 mb-4">
                                <StyledText className="text-gray-300 text-sm leading-6 font-medium italic">"{log.extractedText}"</StyledText>
                            </StyledView>

                            {log.sensitiveKeywordsFound.length > 0 && (
                                <StyledView className="flex-row flex-wrap mb-4">
                                    {log.sensitiveKeywordsFound.map(k => (
                                        <StyledView key={k} className="bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20 mr-2 mb-2">
                                            <StyledText className="text-red-400 text-[10px] font-black uppercase">{k}</StyledText>
                                        </StyledView>
                                    ))}
                                </StyledView>
                            )}

                            <StyledView className="flex-row items-center justify-between mt-2 pt-4 border-t border-slate-800/50">
                                <StyledView className="flex-row items-center flex-1 mr-6">
                                    <StyledText className="text-gray-600 text-[9px] font-black uppercase tracking-widest mr-3">OCR Accuracy</StyledText>
                                    <StyledView className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden border border-slate-700/50">
                                        <StyledView
                                            className={`h-full ${log.confidence > 0.8 ? 'bg-green-500' : 'bg-blue-500'}`}
                                            style={{ width: `${log.confidence * 100}%` }}
                                        />
                                    </StyledView>
                                    <StyledText className="text-gray-400 font-mono text-[10px] ml-3">{(log.confidence * 100).toFixed(0)}%</StyledText>
                                </StyledView>
                                <StyledTouchableOpacity className="p-2 bg-slate-800 rounded-lg">
                                    <Image size={14} color="#3b82f6" />
                                </StyledTouchableOpacity>
                            </StyledView>
                        </StyledView>
                    ))
                )}

                <StyledView className="h-10" />
            </StyledScrollView>

            {/* Agent Picker Modal */}
            <Modal visible={showAgentPicker} transparent animationType="slide">
                <StyledView className="flex-1 justify-end bg-black/60">
                    <StyledView className="w-full bg-slate-900 rounded-t-3xl p-6 border-t border-slate-800 max-h-[70%]">
                        <StyledView className="flex-row justify-between items-center mb-6">
                            <StyledText className="text-xl font-black text-white">Target Scope</StyledText>
                            <StyledTouchableOpacity onPress={() => setShowAgentPicker(false)} className="bg-slate-800 p-2 rounded-full border border-slate-700">
                                <X size={20} color="#fff" />
                            </StyledTouchableOpacity>
                        </StyledView>
                        <StyledScrollView showsVerticalScrollIndicator={false}>
                            {agents.map(a => (
                                <StyledTouchableOpacity
                                    key={a.agentId}
                                    onPress={() => {
                                        setSelectedAgent(a);
                                        setShowAgentPicker(false);
                                    }}
                                    className={`p-4 rounded-2xl mb-3 flex-row items-center border ${selectedAgent?.agentId === a.agentId ? 'bg-blue-900/40 border-blue-500 shadow-lg shadow-blue-500/20' : 'bg-slate-800 border-slate-700'}`}
                                >
                                    <StyledView className={`w-3 h-3 rounded-full mr-4 ${selectedAgent?.agentId === a.agentId ? 'bg-blue-400' : 'bg-slate-600'}`} />
                                    <StyledText className={`text-base font-bold ${selectedAgent?.agentId === a.agentId ? 'text-white' : 'text-gray-400'}`}>
                                        {a.hostname}
                                    </StyledText>
                                </StyledTouchableOpacity>
                            ))}
                            {agents.length === 0 && (
                                <StyledText className="text-gray-500 text-center py-10 italic">No agents active...</StyledText>
                            )}
                        </StyledScrollView>
                    </StyledView>
                </StyledView>
            </Modal>
        </StyledView>
    );
}
