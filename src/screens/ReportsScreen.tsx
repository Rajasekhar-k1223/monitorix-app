import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, Modal, Linking, ActivityIndicator } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { api, API_URL } from '../api/client';
import { FileText, Download, Filter, Calendar, ChevronDown, User, FileSpreadsheet, PlayCircle } from 'lucide-react-native';

import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface Agent {
    agentId: string;
    hostname: string;
}

export default function ReportsScreen() {
    const navigation = useNavigation();
    const [reports, setReports] = useState<any[]>([]);
    const [agents, setAgents] = useState<Agent[]>([]);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showAgentPicker, setShowAgentPicker] = useState(false);

    // Generation State
    const [generating, setGenerating] = useState(false);
    const [reportType, setReportType] = useState('activity');
    const [dateRange, setDateRange] = useState('7d');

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
        }
    };

    const fetchReports = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/reports');
            if (res.data) { setReports(res.data); }
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    };

    useEffect(() => {
        fetchAgents();
        fetchReports();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchAgents();
        fetchReports();
    };

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            const res = await api.post('/api/reports/generate', {
                type: reportType,
                range: dateRange,
            });
            if (res.status === 200) {
                Alert.alert('Success', 'Report generation triggered successfully!');
                fetchReports(); // Refresh list
            } else {
                Alert.alert('Error', 'Failed to generate report');
            }
        } catch (e) {
            Alert.alert('Error', 'Failed to generate report');
        } finally {
            setGenerating(false);
        }
    };

    const handleActivityExport = async () => {
        if (!selectedAgent) {
            Alert.alert('Error', 'Please select an agent first.');
            return;
        }

        const exportUrl = `${API_URL}/api/export/activity/${selectedAgent.agentId}`;
        Linking.openURL(exportUrl).catch(err => {
            Alert.alert('Error', 'Could not open export link: ' + err.message);
        });
    };

    const handleDownload = (id: string, name: string, url?: string) => {
        const downloadUrl = url || `${API_URL}/api/reports/download/${id}`;
        Linking.openURL(downloadUrl).catch(err => {
            Alert.alert('Error', 'Failed to open download link: ' + err.message);
        });
    };

    const ReportTypeOption = ({ value, label }: any) => (
        <StyledTouchableOpacity
            onPress={() => setReportType(value)}
            className={`mr-2 px-4 py-2 rounded-lg border ${reportType === value ? 'bg-blue-600 border-blue-500' : 'bg-slate-800 border-slate-700'}`}
        >
            <StyledText className={`text-xs font-bold ${reportType === value ? 'text-white' : 'text-gray-400'}`}>{label}</StyledText>
        </StyledTouchableOpacity>
    );

    const DateRangeOption = ({ value, label }: any) => (
        <StyledTouchableOpacity
            onPress={() => setDateRange(value)}
            className={`mr-2 px-4 py-2 rounded-lg border ${dateRange === value ? 'bg-purple-600 border-purple-500' : 'bg-slate-800 border-slate-700'}`}
        >
            <StyledText className={`text-xs font-bold ${dateRange === value ? 'text-white' : 'text-gray-400'}`}>{label}</StyledText>
        </StyledTouchableOpacity>
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Reports</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView
                className="flex-1 p-4"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* 1. Activity Export (Real-time) */}
                <StyledView className="bg-slate-900 p-5 rounded-2xl border border-slate-800 mb-6 shadow-xl">
                    <StyledView className="flex-row items-center mb-4">
                        <FileSpreadsheet size={20} color="#22c55e" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">Activity Export (CSV)</StyledText>
                    </StyledView>

                    <StyledText className="text-gray-400 text-xs mb-3">Download real-time activity logs for a specific agent.</StyledText>

                    <StyledTouchableOpacity
                        onPress={() => setShowAgentPicker(true)}
                        className="flex-row items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700 mb-4"
                    >
                        <StyledView className="flex-row items-center">
                            <User size={16} color="#94a3b8" style={{ marginRight: 10 }} />
                            <StyledText className="text-white font-bold text-sm">
                                {selectedAgent ? selectedAgent.hostname : 'Select Agent'}
                            </StyledText>
                        </StyledView>
                        <ChevronDown size={16} color="#94a3b8" />
                    </StyledTouchableOpacity>

                    <StyledTouchableOpacity
                        onPress={handleActivityExport}
                        className="bg-green-600 p-3 rounded-xl flex-row items-center justify-center shadow-lg active:bg-green-700"
                    >
                        <Download size={18} color="white" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold">Export Activity</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>

                {/* 2. Generator Section (Background Jobs) */}
                <StyledView className="bg-slate-900 p-5 rounded-2xl border border-slate-800 mb-6 shadow-xl">
                    <StyledView className="flex-row items-center mb-4">
                        <PlayCircle size={20} color="#3b82f6" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">Report Generator</StyledText>
                    </StyledView>

                    <StyledText className="text-gray-400 text-xs font-bold uppercase mb-2">Report Type</StyledText>
                    <StyledScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
                        <ReportTypeOption value="activity" label="Summary" />
                        <ReportTypeOption value="dlp" label="DLP Violations" />
                        <ReportTypeOption value="productivity" label="Productivity" />
                        <ReportTypeOption value="web" label="Web Usage" />
                    </StyledScrollView>

                    <StyledText className="text-gray-400 text-xs font-bold uppercase mb-2">Time Range</StyledText>
                    <StyledScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
                        <DateRangeOption value="24h" label="24 Hours" />
                        <DateRangeOption value="7d" label="7 Days" />
                        <DateRangeOption value="30d" label="30 Days" />
                    </StyledScrollView>

                    <StyledTouchableOpacity
                        onPress={handleGenerate}
                        disabled={generating}
                        className={`p-3 rounded-xl flex-row items-center justify-center ${generating ? 'bg-blue-800' : 'bg-blue-600'}`}
                    >
                        {generating ? (
                            <ActivityIndicator color="white" size="small" />
                        ) : (
                            <>
                                <FileText size={18} color="white" style={{ marginRight: 8 }} />
                                <StyledText className="text-white font-bold">Trigger Generation</StyledText>
                            </>
                        )}
                    </StyledTouchableOpacity>
                </StyledView>

                {/* 3. List Section */}
                <StyledText className="text-white font-bold mb-4 text-lg">Generated Reports</StyledText>
                {loading && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3].map(i => (
                            <StyledView key={i} className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3 flex-row items-center justify-between">
                                <StyledView className="flex-row items-center flex-1">
                                    <Skeleton width={40} height={40} borderRadius={8} className="mr-3" />
                                    <StyledView className="flex-1">
                                        <Skeleton width="70%" height={16} className="mb-2" />
                                        <Skeleton width="40%" height={10} />
                                    </StyledView>
                                </StyledView>
                                <Skeleton width={36} height={36} borderRadius={18} />
                            </StyledView>
                        ))}
                    </StyledView>
                ) : reports.length === 0 ? (
                    <StyledView className="py-10 items-center border border-dashed border-slate-800 rounded-2xl">
                        <FileText size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4 italic">No generated reports found.</StyledText>
                    </StyledView>
                ) : (
                    reports.map((report) => (
                        <StyledView key={report.id} className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3 flex-row items-center justify-between">
                            <StyledView className="flex-row items-center flex-1">
                                <StyledView className="bg-blue-900/30 p-2 rounded-lg mr-3">
                                    <FileText size={20} color="#60a5fa" />
                                </StyledView>
                                <StyledView className="flex-1">
                                    <StyledText className="text-white font-bold text-sm mb-1">{report.name || report.title}</StyledText>
                                    <StyledView className="flex-row items-center gap-2">
                                        <StyledText className="text-gray-400 text-[10px] uppercase font-bold">{report.type}</StyledText>
                                        <StyledText className="text-gray-600 text-[10px]">•</StyledText>
                                        <StyledText className="text-gray-500 text-[10px]">{new Date(report.date || report.Timestamp).toLocaleDateString()}</StyledText>
                                    </StyledView>
                                </StyledView>
                            </StyledView>

                            <StyledTouchableOpacity
                                onPress={() => handleDownload(report.id, report.name || report.title, report.url)}
                                className="bg-slate-700 p-2 rounded-full active:bg-slate-600 border border-slate-600"
                            >
                                <Download size={18} color="#fff" />
                            </StyledTouchableOpacity>
                        </StyledView>
                    ))
                )}
                <StyledView className="h-20" />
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
