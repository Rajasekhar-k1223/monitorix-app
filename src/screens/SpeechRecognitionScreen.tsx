import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator, Modal } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Mic, AlertCircle, Play, Speaker, Clock, ShieldAlert, ChevronDown, User } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface SpeechLog {
    Id: number;
    AgentId: string;
    AudioUrl: string;
    TranscribedText: string;
    Confidence: number;
    DurationSeconds: number;
    FlaggedKeywordsJson: string;
    Timestamp: string;
}

interface Agent {
    agentId: string;
    hostname: string;
}

export default function SpeechRecognitionScreen() {
    const [logs, setLogs] = useState<SpeechLog[]>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showAgentPicker, setShowAgentPicker] = useState(false);
    const navigation = useNavigation<any>();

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
        } catch (e) {
            console.error('Failed to fetch agents', e);
        } finally {
            setLoading(false);
        }
    };

    const fetchLogs = async (agentId: string) => {
        setLoadingLogs(true);
        try {
            const res = await api.get(`/api/speech/list/${agentId}`);
            setLogs(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load speech logs.');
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
        }
    };

    const parseKeywords = (json: string) => {
        try {
            return JSON.parse(json);
        } catch {
            return [];
        }
    };

    const handleBack = () => navigation.goBack();

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={handleBack}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Speech Analysis</StyledText>
                <StyledTouchableOpacity onPress={onRefresh}>
                    <Mic size={20} color={selectedAgent ? "#ef4444" : "#475569"} />
                </StyledTouchableOpacity>
            </StyledView>

            {/* Agent Selector */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledTouchableOpacity
                    onPress={() => setShowAgentPicker(true)}
                    className="flex-row items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700"
                >
                    <StyledView className="flex-row items-center">
                        <User size={18} color="#94a3b8" style={{ marginRight: 10 }} />
                        <StyledText className="text-white font-bold">
                            {selectedAgent ? selectedAgent.hostname : 'Select Agent'}
                        </StyledText>
                    </StyledView>
                    <ChevronDown size={18} color="#94a3b8" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Engine Info */}
                <StyledView className="bg-slate-900 rounded-2xl border border-slate-800 p-5 mb-6 shadow-sm">
                    <StyledView className="flex-row items-center mb-4">
                        <Speaker size={20} color="#ef4444" />
                        <StyledText className="text-white font-bold ml-2 text-lg">Engine Status</StyledText>
                    </StyledView>
                    <StyledView className="space-y-3">
                        <StyledView className="flex-row justify-between items-center bg-slate-800/50 p-3 rounded-lg">
                            <StyledText className="text-gray-400 text-xs">Engine</StyledText>
                            <StyledText className="text-green-400 text-xs font-mono font-bold">System.Speech (Native)</StyledText>
                        </StyledView>
                        <StyledView className="flex-row justify-between items-center bg-slate-800/50 p-3 rounded-lg">
                            <StyledText className="text-gray-400 text-xs">Processing Mode</StyledText>
                            <StyledText className="text-white text-xs">Batch (30s intervals)</StyledText>
                        </StyledView>
                    </StyledView>
                </StyledView>

                {loadingLogs && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3].map(i => (
                            <StyledView key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4">
                                <Skeleton height={12} width="40%" className="mb-2" />
                                <StyledView className="flex-row items-center mb-3">
                                    <Skeleton height={40} width={40} borderRadius={20} className="mr-3" />
                                    <Skeleton height={20} className="flex-1" />
                                </StyledView>
                                <Skeleton height={40} className="mb-2" />
                            </StyledView>
                        ))}
                    </StyledView>
                ) : logs.map((log) => {
                    const keywords = parseKeywords(log.FlaggedKeywordsJson);
                    return (
                        <StyledView
                            key={log.Id}
                            className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4 shadow-sm"
                        >
                            <StyledView className="flex-row justify-between items-start mb-3">
                                <StyledView>
                                    <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">{log.AgentId}</StyledText>
                                    <StyledText className="text-gray-600 text-[10px]">{new Date(log.Timestamp).toLocaleString()}</StyledText>
                                </StyledView>
                                <StyledView className={`px-2 py-0.5 rounded ${keywords.length > 0 ? 'bg-red-900/40 border border-red-800/50' : 'bg-slate-800 border border-slate-700'}`}>
                                    <StyledText className={`text-[10px] font-bold ${keywords.length > 0 ? 'text-red-400' : 'text-gray-500'}`}>
                                        {keywords.length > 0 ? 'FLAGGED' : 'NEUTRAL'}
                                    </StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="flex-row items-center mb-3">
                                <StyledTouchableOpacity className="bg-blue-600 w-10 h-10 rounded-full items-center justify-center mr-3 active:bg-blue-700 shadow-lg">
                                    <Play size={18} color="white" fill="white" />
                                </StyledTouchableOpacity>
                                <StyledView className="flex-1">
                                    <StyledView className="flex-row justify-between items-center mb-1">
                                        <StyledText className="text-gray-300 text-xs font-bold">Recorded Audio</StyledText>
                                        <StyledText className="text-gray-500 text-[10px] font-mono">{log.DurationSeconds.toFixed(1)}s</StyledText>
                                    </StyledView>
                                    <StyledView className="bg-slate-800 h-1 rounded-full overflow-hidden">
                                        <StyledView className="bg-blue-500 w-[65%] h-full" />
                                    </StyledView>
                                </StyledView>
                            </StyledView>

                            <StyledView className="bg-black/50 p-3 rounded-lg border border-slate-800/50 mb-3">
                                <StyledText className="text-gray-400 text-xs leading-5 italic">
                                    "{log.TranscribedText}"
                                </StyledText>
                            </StyledView>

                            {keywords.length > 0 && (
                                <StyledView className="flex-row items-center mt-1">
                                    <ShieldAlert size={14} color="#ef4444" />
                                    <StyledView className="flex-row flex-wrap flex-1 ml-2">
                                        {keywords.map((k: string) => (
                                            <StyledView key={k} className="bg-red-900/20 px-2 py-0.5 rounded border border-red-500/20 mr-1 mb-1">
                                                <StyledText className="text-red-400 text-[8px] font-bold uppercase tracking-tighter">{k}</StyledText>
                                            </StyledView>
                                        ))}
                                    </StyledView>
                                </StyledView>
                            )}
                        </StyledView>
                    );
                })}

                {!loadingLogs && logs.length === 0 && selectedAgent && (
                    <StyledView className="py-20 items-center">
                        <Mic size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4">No audio logs found.</StyledText>
                        <StyledText className="text-gray-600 text-xs mt-2 text-center px-10">
                            Recording for {selectedAgent.hostname} will appear here after analysis.
                        </StyledText>
                    </StyledView>
                )}

                {!selectedAgent && !loading && (
                    <StyledView className="py-20 items-center">
                        <User size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4">No agent selected.</StyledText>
                    </StyledView>
                )}

                <StyledView className="h-10" />
            </StyledScrollView>

            {/* Agent Picker Modal */}
            <Modal visible={showAgentPicker} transparent animationType="slide">
                <StyledView className="flex-1 justify-end bg-black/60">
                    <StyledView className="bg-slate-900 rounded-t-3xl p-6 border-t border-slate-800">
                        <StyledView className="flex-row justify-between items-center mb-6">
                            <StyledText className="text-xl font-bold text-white">Select Agent</StyledText>
                            <StyledTouchableOpacity onPress={() => setShowAgentPicker(false)}>
                                <StyledText className="text-blue-400 font-bold">Close</StyledText>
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
                                    className={`p-4 rounded-xl mb-2 flex-row items-center border ${selectedAgent?.agentId === a.agentId ? 'bg-blue-900/40 border-blue-500' : 'bg-slate-800 border-slate-700'}`}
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
