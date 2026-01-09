import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, Modal } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { FileText, Download, Filter, Calendar } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function ReportsScreen() {
    const navigation = useNavigation();
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Generation State
    const [generating, setGenerating] = useState(false);
    const [reportType, setReportType] = useState('activity');
    const [dateRange, setDateRange] = useState('7d');

    const fetchReports = async () => {
        try {
            const res = await api.get('/api/reports');
            if (res.data) setReports(res.data);
        } catch (e) { console.error(e); }
        finally { setRefreshing(false); }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchReports();
    };

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            const res = await api.post('/api/reports/generate', {
                type: reportType,
                range: dateRange
            });
            if (res.status === 200) {
                Alert.alert("Success", "Report generated successfully!");
                fetchReports(); // Refresh list
            } else {
                Alert.alert("Error", "Failed to generate report");
            }
        } catch (e) {
            Alert.alert("Error", "Failed to generate report");
        } finally {
            setGenerating(false);
        }
    };

    const handleDownload = (id: string, name: string) => {
        // Ideally this would download to file system or open URL
        // For now, simpler implementation assuming backend sends file stream or URL
        Alert.alert("Download", `Downloading ${name}... (Feature to be fully integrated with filesystem)`);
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
                {/* Generator Section */}
                <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6">
                    <StyledText className="text-white font-bold mb-4">Generate New Report</StyledText>

                    <StyledText className="text-gray-400 text-xs font-bold uppercase mb-2">Report Type</StyledText>
                    <StyledScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
                        <ReportTypeOption value="activity" label="Activity Summary" />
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
                        className={`p-3 rounded-lg flex-row items-center justify-center ${generating ? 'bg-green-800' : 'bg-green-600'}`}
                    >
                        {generating ? (
                            <StyledText className="text-white font-bold">Generating...</StyledText>
                        ) : (
                            <>
                                <FileText size={18} color="white" style={{ marginRight: 8 }} />
                                <StyledText className="text-white font-bold">Generate Report</StyledText>
                            </>
                        )}
                    </StyledTouchableOpacity>
                </StyledView>

                {/* List Section */}
                <StyledText className="text-white font-bold mb-4 text-lg">Recent Reports</StyledText>
                {reports.length === 0 ? (
                    <StyledText className="text-gray-500 text-center italic mt-4">No reports found.</StyledText>
                ) : (
                    reports.map((report) => (
                        <StyledView key={report.id} className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3 flex-row items-center justify-between">
                            <StyledView className="flex-row items-center flex-1">
                                <StyledView className="bg-blue-900/30 p-2 rounded-lg mr-3">
                                    <FileText size={20} color="#60a5fa" />
                                </StyledView>
                                <View>
                                    <StyledText className="text-white font-bold text-sm mb-1">{report.name}</StyledText>
                                    <StyledView className="flex-row items-center gap-2">
                                        <StyledText className="text-gray-400 text-xs">{report.type}</StyledText>
                                        <StyledText className="text-gray-600 text-xs">•</StyledText>
                                        <StyledText className="text-gray-400 text-xs">{report.date}</StyledText>
                                    </StyledView>
                                </View>
                            </StyledView>

                            <StyledTouchableOpacity
                                onPress={() => handleDownload(report.id, report.name)}
                                className="bg-slate-700 p-2 rounded-full"
                            >
                                <Download size={18} color="#94a3b8" />
                            </StyledTouchableOpacity>
                        </StyledView>
                    ))
                )}
            </StyledScrollView>
        </StyledView>
    );
}
