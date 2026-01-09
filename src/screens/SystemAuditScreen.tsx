import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, TextInput } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);

export default function SystemAuditScreen() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const navigation = useNavigation();

    const fetchLogs = async () => {
        try {
            const userJson = await EncryptedStorage.getItem('user_info');
            const user = userJson ? JSON.parse(userJson) : null;
            const tenantId = user?.tenantId || 1;

            const res = await api.get(`/api/audit?tenantId=${tenantId}`);
            if (res.data) setLogs(res.data);
        } catch (e) {
            console.error(e);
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

    const filteredLogs = logs.filter(log =>
        (log.actor?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (log.action?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (log.target?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Audit Logs</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Search Bar */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledTextInput
                    placeholder="Search logs..."
                    placeholderTextColor="#94a3b8"
                    className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700"
                    value={searchTerm}
                    onChangeText={setSearchTerm}
                />
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledText className="text-white text-center mt-10">Loading...</StyledText>
                ) : filteredLogs.length > 0 ? filteredLogs.map(log => (
                    <StyledView key={log.id} className="bg-slate-800 p-3 rounded-lg mb-3 border border-slate-700">
                        <StyledView className="flex-row justify-between mb-1">
                            <StyledText className="text-emerald-400 font-bold text-sm">{log.actor}</StyledText>
                            <StyledText className="text-gray-500 text-xs">{new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString()}</StyledText>
                        </StyledView>
                        <StyledView className="flex-row items-center gap-2 mb-1">
                            <StyledView className={`px-2 py-0.5 rounded ${log.action.includes('Delete') ? 'bg-red-900/50' : 'bg-blue-900/50'}`}>
                                <StyledText className={`text-xs ${log.action.includes('Delete') ? 'text-red-300' : 'text-blue-300'}`}>{log.action}</StyledText>
                            </StyledView>
                            <StyledText className="text-gray-300 text-xs font-mono">{log.target}</StyledText>
                        </StyledView>
                        <StyledText className="text-gray-400 text-xs italic">{log.details}</StyledText>
                    </StyledView>
                )) : (
                    <StyledText className="text-gray-500 text-center mt-10">No matching logs found.</StyledText>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
