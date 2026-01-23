import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator, Modal } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Mail, ShieldAlert, CheckCircle, Paperclip, Clock, User, FileText, Download, X } from 'lucide-react-native';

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

export default function MailProcessingScreen() {
    const [logs, setLogs] = useState<MailLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedLog, setSelectedLog] = useState<MailLog | null>(null);
    const navigation = useNavigation<any>();

    const fetchLogs = async () => {
        try {
            const res = await api.get('/api/mail/');
            setLogs(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Failed to load mail logs.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchLogs();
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
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Mail Processing</StyledText>
                <StyledTouchableOpacity onPress={onRefresh}>
                    <Clock size={20} color="#3b82f6" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <ActivityIndicator color="#3b82f6" size="large" />
                ) : logs.map((log) => (
                    <StyledTouchableOpacity
                        key={log.Id}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4 shadow-sm"
                        onPress={() => setSelectedLog(log)}
                    >
                        <StyledView className="flex-row justify-between items-start mb-2">
                            <StyledView className="flex-1 mr-2">
                                <StyledText className="text-white font-bold text-lg" numberOfLines={1}>{log.Subject || "(No Subject)"}</StyledText>
                                <StyledText className="text-gray-500 text-xs">{new Date(log.Timestamp).toLocaleString()}</StyledText>
                            </StyledView>
                            <StyledView className={`px-2 py-1 rounded ${log.RiskLevel === 'High' ? 'bg-red-900/40 border border-red-800/50' : 'bg-green-900/40 border border-green-800/50'}`}>
                                <StyledText className={`text-[10px] font-bold ${log.RiskLevel === 'High' ? 'text-red-400' : 'text-green-400'}`}>
                                    {log.RiskLevel.toUpperCase()}
                                </StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledView className="flex-row items-center mb-1">
                            <User size={12} color="#64748b" />
                            <StyledText className="text-blue-400 text-xs ml-1 font-mono">{log.Sender}</StyledText>
                        </StyledView>

                        <StyledText className="text-gray-400 text-sm mt-2" numberOfLines={2}>
                            {log.BodyPreview || "No content preview available."}
                        </StyledText>

                        <StyledView className="flex-row justify-between items-center mt-3 pt-3 border-t border-slate-800/50">
                            <StyledText className="text-gray-600 text-[10px] font-mono">Agent: {log.AgentId}</StyledText>
                            {log.HasAttachments && (
                                <StyledView className="flex-row items-center">
                                    <Paperclip size={12} color="#94a3b8" />
                                    <StyledText className="text-gray-400 text-[10px] ml-1">Attachments</StyledText>
                                </StyledView>
                            )}
                        </StyledView>
                    </StyledTouchableOpacity>
                ))}

                {!loading && logs.length === 0 && (
                    <StyledView className="py-20 items-center">
                        <Mail size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4">No intercepted emails found.</StyledText>
                    </StyledView>
                )}
            </StyledScrollView>

            {/* Details Modal */}
            <Modal visible={!!selectedLog} animationType="slide" transparent={true}>
                <StyledView className="flex-1 bg-black/80 items-center justify-end">
                    <StyledView className="w-full bg-slate-900 rounded-t-3xl p-6 border-t border-slate-800 h-[85%]">
                        <StyledView className="flex-row justify-between items-center mb-6">
                            <StyledText className="text-xl font-bold text-white">Message Details</StyledText>
                            <StyledTouchableOpacity onPress={() => setSelectedLog(null)} className="bg-slate-800 p-2 rounded-full">
                                <X size={20} color="#94a3b8" />
                            </StyledTouchableOpacity>
                        </StyledView>

                        {selectedLog && (
                            <StyledScrollView className="flex-1">
                                <StyledView className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 mb-6 font-mono">
                                    <StyledView className="mb-3">
                                        <StyledText className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mb-1">Subject</StyledText>
                                        <StyledText className="text-white font-bold text-lg">{selectedLog.Subject}</StyledText>
                                    </StyledView>
                                    <StyledView className="flex-row justify-between mb-3">
                                        <StyledView className="flex-1 mr-2">
                                            <StyledText className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mb-1">From</StyledText>
                                            <StyledText className="text-blue-300 text-xs">{selectedLog.Sender}</StyledText>
                                        </StyledView>
                                        <StyledView className="flex-1">
                                            <StyledText className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mb-1">To</StyledText>
                                            <StyledText className="text-purple-300 text-xs">{selectedLog.Recipient}</StyledText>
                                        </StyledView>
                                    </StyledView>
                                    <StyledView className="flex-row justify-between p-2 bg-slate-900 rounded-lg">
                                        <StyledText className="text-gray-400 text-[10px]">{new Date(selectedLog.Timestamp).toLocaleString()}</StyledText>
                                        <StyledText className={`${selectedLog.RiskLevel === 'High' ? 'text-red-400' : 'text-green-400'} text-[10px] font-bold`}>{selectedLog.RiskLevel.toUpperCase()} RISK</StyledText>
                                    </StyledView>
                                </StyledView>

                                {selectedLog.HasAttachments && selectedLog.Attachments && (
                                    <StyledView className="mb-6">
                                        <StyledView className="flex-row items-center mb-3">
                                            <Paperclip size={16} color="#94a3b8" />
                                            <StyledText className="text-gray-400 font-bold ml-2 uppercase text-xs tracking-wider">Attachments</StyledText>
                                        </StyledView>
                                        {selectedLog.Attachments.map(att => (
                                            <StyledView key={att.Id} className="bg-slate-800 border border-slate-700 p-3 rounded-xl flex-row justify-between items-center mb-2">
                                                <StyledView className="flex-row items-center flex-1 mr-2">
                                                    <FileText size={16} color="#3b82f6" />
                                                    <StyledText className="text-gray-300 text-xs ml-2 flex-1" numberOfLines={1}>{att.FileName}</StyledText>
                                                </StyledView>
                                                <StyledText className="text-gray-500 text-[10px] mr-3">{formatBytes(att.Size)}</StyledText>
                                                <StyledTouchableOpacity className="bg-blue-600/20 p-2 rounded-lg">
                                                    <Download size={14} color="#3b82f6" />
                                                </StyledTouchableOpacity>
                                            </StyledView>
                                        ))}
                                    </StyledView>
                                )}

                                <StyledView className="mb-10">
                                    <StyledView className="flex-row items-center mb-3">
                                        <FileText size={16} color="#94a3b8" />
                                        <StyledText className="text-gray-400 font-bold ml-2 uppercase text-xs tracking-wider">Body Preview</StyledText>
                                    </StyledView>
                                    <StyledView className="bg-black p-4 rounded-xl border border-slate-800">
                                        <StyledText className="text-gray-300 text-sm leading-6">
                                            {selectedLog.BodyPreview || "(No body content captured)"}
                                        </StyledText>
                                    </StyledView>
                                </StyledView>
                            </StyledScrollView>
                        )}
                    </StyledView>
                </StyledView>
            </Modal>
        </StyledView>
    );
}
