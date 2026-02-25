import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator, Modal, Linking } from 'react-native';
import { api, API_URL } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Mail, ShieldAlert, CheckCircle, Paperclip, Clock, User, FileText, Download, X, Inbox, ChevronDown } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface Attachment {
    Id: number;
    FileName: string;
    Size: number;
}

interface MailLog {
    Id: number;
    AgentId: string;
    Sender: string;
    Recipient: string;
    Subject: string;
    BodyPreview: string;
    HasAttachments: boolean;
    RiskLevel: string;
    Timestamp: string;
    Attachments?: Attachment[];
}

interface Agent {
    agentId: string;
    hostname: string;
}

export default function MailProcessingScreen() {
    const [logs, setLogs] = useState<MailLog[]>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedLog, setSelectedLog] = useState<MailLog | null>(null);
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

    const fetchLogs = async (agentId: string) => {
        setLoadingLogs(true);
        try {
            const res = await api.get(`/api/mail/${agentId}`);
            setLogs(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load mail logs.');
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

    const handleAttachmentDownload = (attachmentId: number, fileName: string) => {
        const downloadUrl = `${API_URL}/api/mail/attachment/${attachmentId}`;
        Linking.openURL(downloadUrl).catch(err => {
            Alert.alert('Error', 'Could not open download link: ' + err.message);
        });
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-md">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Mail Security</StyledText>
                <StyledTouchableOpacity onPress={onRefresh} className="p-2">
                    <Inbox size={20} color="#3b82f6" />
                </StyledTouchableOpacity>
            </StyledView>

            {/* Agent Selector */}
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
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loadingLogs && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3, 4].map(i => (
                            <StyledView
                                key={i}
                                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-4"
                            >
                                <StyledView className="flex-row justify-between mb-4">
                                    <StyledView className="flex-1 mr-4">
                                        <Skeleton width="90%" height={24} className="mb-2" />
                                        <Skeleton width="40%" height={10} />
                                    </StyledView>
                                    <Skeleton width={60} height={20} borderRadius={10} />
                                </StyledView>
                                <Skeleton width="50%" height={12} className="mb-4" />
                                <Skeleton width="100%" height={40} borderRadius={10} className="mb-4" />
                                <StyledView className="flex-row justify-between">
                                    <Skeleton width="30%" height={8} />
                                    <Skeleton width="20%" height={8} />
                                </StyledView>
                            </StyledView>
                        ))}
                    </StyledView>
                ) : logs.length === 0 ? (
                    <StyledView className="py-20 items-center border border-dashed border-slate-800 rounded-3xl mt-4">
                        <Mail size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4 font-bold">No intercepted emails found.</StyledText>
                        <StyledText className="text-gray-600 text-xs mt-2 text-center px-10">Monitoring {selectedAgent?.hostname || 'agents'} for SMTP/IMAP traffic...</StyledText>
                    </StyledView>
                ) : (
                    logs.map((log) => (
                        <StyledTouchableOpacity
                            key={log.Id}
                            className={`bg-slate-900 border rounded-2xl p-5 mb-5 shadow-xl ${log.RiskLevel === 'High' ? 'border-red-900/50' : 'border-slate-800'}`}
                            onPress={() => setSelectedLog(log)}
                        >
                            <StyledView className="flex-row justify-between items-start mb-3">
                                <StyledView className="flex-1 mr-4">
                                    <StyledText className="text-white font-black text-lg leading-6" numberOfLines={1}>{log.Subject || '(No Subject)'}</StyledText>
                                    <StyledView className="flex-row items-center mt-1">
                                        <Clock size={10} color="#475569" style={{ marginRight: 5 }} />
                                        <StyledText className="text-gray-500 text-[10px] font-bold">{new Date(log.Timestamp).toLocaleString()}</StyledText>
                                    </StyledView>
                                </StyledView>
                                <StyledView className={`px-2 py-1 rounded-full border ${log.RiskLevel === 'High' ? 'bg-red-900/40 border-red-500/30' : 'bg-green-900/40 border-green-500/30'}`}>
                                    <StyledText className={`text-[9px] font-black uppercase tracking-tighter ${log.RiskLevel === 'High' ? 'text-red-400' : 'text-green-400'}`}>
                                        {log.RiskLevel.toUpperCase()} RISK
                                    </StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="flex-row items-center mb-3 bg-slate-800/40 p-2 rounded-lg border border-slate-700/30">
                                <User size={12} color="#64748b" style={{ marginRight: 8 }} />
                                <StyledText className="text-blue-400 text-[11px] font-mono font-bold" numberOfLines={1}>{log.Sender}</StyledText>
                            </StyledView>

                            <StyledView className="bg-black/20 p-4 rounded-xl border border-slate-800/40 mb-4">
                                <StyledText className="text-gray-400 text-sm leading-5" numberOfLines={2}>
                                    {log.BodyPreview || 'No content preview available.'}
                                </StyledText>
                            </StyledView>

                            <StyledView className="flex-row justify-between items-center pt-3 border-t border-slate-800/50">
                                <StyledView className="flex-row items-center">
                                    <StyledText className="text-gray-600 text-[10px] font-black uppercase tracking-widest">Agent: </StyledText>
                                    <StyledText className="text-gray-500 text-[10px] font-mono">{log.AgentId}</StyledText>
                                </StyledView>
                                {log.HasAttachments && (
                                    <StyledView className="flex-row items-center bg-blue-900/20 px-2 py-1 rounded-md">
                                        <Paperclip size={10} color="#3b82f6" style={{ marginRight: 4 }} />
                                        <StyledText className="text-blue-400 text-[9px] font-black uppercase">Attachments</StyledText>
                                    </StyledView>
                                )}
                            </StyledView>
                        </StyledTouchableOpacity>
                    ))
                )}

                <StyledView className="h-10" />
            </StyledScrollView>

            {/* Details Modal */}
            <Modal visible={!!selectedLog} animationType="slide" transparent={true}>
                <StyledView className="flex-1 bg-black/80 items-center justify-end">
                    <StyledView className="w-full bg-slate-900 rounded-t-3xl p-6 border-t border-slate-800 h-[85%] shadow-2xl">
                        <StyledView className="flex-row justify-between items-center mb-6">
                            <StyledText className="text-xl font-black text-white">Security Inspection</StyledText>
                            <StyledTouchableOpacity onPress={() => setSelectedLog(null)} className="bg-slate-800 p-2 rounded-full border border-slate-700 shadow-md">
                                <X size={20} color="#fff" />
                            </StyledTouchableOpacity>
                        </StyledView>

                        {selectedLog && (
                            <StyledScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                                <StyledView className="bg-slate-800/40 p-5 rounded-2xl border border-slate-700/40 mb-6 shadow-sm">
                                    <StyledView className="mb-5 pb-5 border-b border-slate-700/30">
                                        <StyledText className="text-gray-500 text-[9px] font-black uppercase tracking-[2px] mb-2">Subject Header</StyledText>
                                        <StyledText className="text-white font-black text-xl leading-7">{selectedLog.Subject || '(No Subject)'}</StyledText>
                                    </StyledView>

                                    <StyledView className="flex-row justify-between mb-5">
                                        <StyledView className="flex-1 mr-4">
                                            <StyledText className="text-gray-500 text-[9px] font-black uppercase tracking-[2px] mb-1">Source (From)</StyledText>
                                            <StyledText className="text-blue-300 text-xs font-bold font-mono">{selectedLog.Sender}</StyledText>
                                        </StyledView>
                                        <StyledView className="flex-1">
                                            <StyledText className="text-gray-500 text-[9px] font-black uppercase tracking-[2px] mb-1">Target (To)</StyledText>
                                            <StyledText className="text-purple-300 text-xs font-bold font-mono">{selectedLog.Recipient}</StyledText>
                                        </StyledView>
                                    </StyledView>

                                    <StyledView className="flex-row justify-between items-center p-3 bg-slate-900/60 rounded-xl border border-slate-800/40">
                                        <StyledView className="flex-row items-center">
                                            <Clock size={12} color="#64748b" style={{ marginRight: 6 }} />
                                            <StyledText className="text-gray-400 text-[10px] font-black">{new Date(selectedLog.Timestamp).toLocaleString()}</StyledText>
                                        </StyledView>
                                        <StyledView className={`px-2 py-0.5 rounded-md ${selectedLog.RiskLevel === 'High' ? 'bg-red-500' : 'bg-green-500'}`}>
                                            <StyledText className="text-white text-[9px] font-black uppercase tracking-tighter">{selectedLog.RiskLevel} Risk</StyledText>
                                        </StyledView>
                                    </StyledView>
                                </StyledView>

                                {selectedLog.HasAttachments && selectedLog.Attachments && (
                                    <StyledView className="mb-6">
                                        <StyledView className="flex-row items-center mb-4">
                                            <StyledView className="bg-blue-600/20 p-1.5 rounded-lg mr-3">
                                                <Paperclip size={16} color="#3b82f6" />
                                            </StyledView>
                                            <StyledText className="text-white font-black uppercase text-sm tracking-widest">Captured Attachments</StyledText>
                                        </StyledView>

                                        {selectedLog.Attachments.map(att => (
                                            <StyledView key={att.Id} className="bg-slate-800 border border-slate-700/50 p-4 rounded-xl flex-row justify-between items-center mb-3 shadow-sm">
                                                <StyledView className="flex-row items-center flex-1 mr-4">
                                                    <StyledView className="bg-slate-900 p-2 rounded-lg mr-3 shadow-md">
                                                        <FileText size={18} color="#3b82f6" />
                                                    </StyledView>
                                                    <StyledView className="flex-1">
                                                        <StyledText className="text-white font-bold text-xs" numberOfLines={1}>{att.FileName}</StyledText>
                                                        <StyledText className="text-gray-500 text-[9px] font-mono mt-0.5">{formatBytes(att.Size)}</StyledText>
                                                    </StyledView>
                                                </StyledView>
                                                <StyledTouchableOpacity
                                                    onPress={() => handleAttachmentDownload(att.Id, att.FileName)}
                                                    className="bg-blue-600 p-2.5 rounded-xl shadow-lg border border-blue-500/50 active:bg-blue-700"
                                                >
                                                    <Download size={16} color="#fff" />
                                                </StyledTouchableOpacity>
                                            </StyledView>
                                        ))}
                                    </StyledView>
                                )}

                                <StyledView className="mb-10">
                                    <StyledView className="flex-row items-center mb-4">
                                        <StyledView className="bg-slate-600/20 p-1.5 rounded-lg mr-3">
                                            <FileText size={16} color="#94a3b8" />
                                        </StyledView>
                                        <StyledText className="text-white font-black uppercase text-sm tracking-widest">Metadata Extraction</StyledText>
                                    </StyledView>
                                    <StyledView className="bg-black/60 p-5 rounded-2xl border border-slate-800 shadow-inner">
                                        <StyledText className="text-gray-300 text-sm leading-7 font-medium">
                                            {selectedLog.BodyPreview || '(No body content captured by agent)'}
                                        </StyledText>
                                    </StyledView>
                                </StyledView>
                            </StyledScrollView>
                        )}
                    </StyledView>
                </StyledView>
            </Modal>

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
