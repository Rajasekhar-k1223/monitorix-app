import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Image, Search, AlertTriangle, CheckCircle, Clock, ShieldAlert } from 'lucide-react-native';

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

export default function ImageRecognitionScreen() {
    const [logs, setLogs] = useState<OCRLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation<any>();

    const fetchLogs = async () => {
        try {
            const res = await api.get('/api/ocr');
            setLogs(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Failed to load OCR logs.");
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

    const triggerSimulation = async () => {
        try {
            await api.post('/api/ocr/process/simulated-screen-123?agentId=DESKTOP-DEMO');
            onRefresh();
        } catch (e) {
            Alert.alert("Error", "Simulation failed.");
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Image Recognition</StyledText>
                <StyledTouchableOpacity onPress={triggerSimulation}>
                    <ShieldAlert size={20} color="#a855f7" />
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Overview Stats */}
                <StyledView className="flex-row justify-between mb-6">
                    <StyledView className="flex-1 bg-slate-900 p-4 rounded-xl border border-slate-800 mr-2 items-center">
                        <StyledText className="text-gray-500 text-[10px] font-bold uppercase">Scanned</StyledText>
                        <StyledText className="text-white font-bold text-xl">{logs.length}</StyledText>
                    </StyledView>
                    <StyledView className="flex-1 bg-slate-900 p-4 rounded-xl border border-slate-800 items-center">
                        <StyledText className="text-gray-500 text-[10px] font-bold uppercase">Detected</StyledText>
                        <StyledText className="text-red-400 font-bold text-xl">{logs.filter(l => l.sensitiveKeywordsFound.length > 0).length}</StyledText>
                    </StyledView>
                </StyledView>

                {loading && !refreshing ? (
                    <ActivityIndicator color="#3b82f6" size="large" />
                ) : logs.map((log) => (
                    <StyledView
                        key={log.id}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4 shadow-sm"
                    >
                        <StyledView className="flex-row justify-between items-start mb-3">
                            <StyledView>
                                <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">{log.agentId}</StyledText>
                                <StyledText className="text-gray-600 text-[10px]">{new Date(log.timestamp).toLocaleString()}</StyledText>
                            </StyledView>
                            <StyledView className={`px-2 py-0.5 rounded ${log.sensitiveKeywordsFound.length > 0 ? 'bg-red-900/40 border border-red-800/50' : 'bg-green-900/40 border border-green-800/50'}`}>
                                <StyledText className={`text-[10px] font-bold ${log.sensitiveKeywordsFound.length > 0 ? 'text-red-400' : 'text-green-400'}`}>
                                    {log.sensitiveKeywordsFound.length > 0 ? 'SENSITIVE' : 'CLEAN'}
                                </StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledView className="bg-black/50 p-3 rounded-lg border border-slate-800/50 mb-3">
                            <StyledText className="text-gray-300 text-sm leading-5 italic">"{log.extractedText}"</StyledText>
                        </StyledView>

                        {log.sensitiveKeywordsFound.length > 0 && (
                            <StyledView className="flex-row flex-wrap mb-3">
                                {log.sensitiveKeywordsFound.map(k => (
                                    <StyledView key={k} className="bg-red-900/20 px-2 py-0.5 rounded border border-red-500/20 mr-1 mb-1">
                                        <StyledText className="text-red-400 text-[10px] font-bold">{k}</StyledText>
                                    </StyledView>
                                ))}
                            </StyledView>
                        )}

                        <StyledView className="flex-row items-center justify-between mt-2 pt-3 border-t border-slate-800/50">
                            <StyledView className="flex-row items-center flex-1 mr-4">
                                <StyledText className="text-gray-500 text-[10px] mr-2">Confidence</StyledText>
                                <StyledView className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <StyledView
                                        className="h-full bg-blue-500"
                                        style={{ width: `${log.confidence * 100}%` }}
                                    />
                                </StyledView>
                                <StyledText className="text-gray-500 text-[10px] ml-2 font-mono">{(log.confidence * 100).toFixed(0)}%</StyledText>
                            </StyledView>
                            <Image size={12} color="#475569" />
                        </StyledView>
                    </StyledView>
                ))}

                {!loading && logs.length === 0 && (
                    <StyledView className="py-20 items-center">
                        <Image size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4">No OCR logs found.</StyledText>
                        <StyledTouchableOpacity
                            onPress={triggerSimulation}
                            className="mt-6 bg-purple-600/20 px-6 py-2 rounded-lg border border-purple-500/30"
                        >
                            <StyledText className="text-purple-400 font-bold text-sm">Simulate Scan</StyledText>
                        </StyledTouchableOpacity>
                    </StyledView>
                )}

                <StyledView className="h-10" />
            </StyledScrollView>
        </StyledView>
    );
}
