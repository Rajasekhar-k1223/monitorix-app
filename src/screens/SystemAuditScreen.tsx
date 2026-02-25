import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, TextInput } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';
import { Search, History, Shield, User } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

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
            if (res.data) { setLogs(res.data); }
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
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-md">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">System Audit</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Search Bar */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledView className="flex-row items-center bg-slate-800 rounded-xl border border-slate-700 px-4 h-12">
                    <Search size={18} color="#94a3b8" />
                    <StyledTextInput
                        placeholder="Filter audit trail..."
                        placeholderTextColor="#475569"
                        className="flex-1 text-white p-2 text-sm"
                        value={searchTerm}
                        onChangeText={setSearchTerm}
                    />
                </StyledView>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3, 4, 5].map(i => (
                            <StyledView key={i} className="bg-slate-900 p-4 rounded-2xl mb-3 border border-slate-800">
                                <StyledView className="flex-row justify-between mb-3">
                                    <Skeleton width={80} height={12} />
                                    <Skeleton width={100} height={10} />
                                </StyledView>
                                <StyledView className="flex-row gap-2 mb-2">
                                    <Skeleton width={60} height={18} borderRadius={9} />
                                    <Skeleton width={120} height={18} borderRadius={4} />
                                </StyledView>
                                <Skeleton width="100%" height={10} />
                            </StyledView>
                        ))}
                    </StyledView>
                ) : filteredLogs.length > 0 ? filteredLogs.map(log => (
                    <StyledView key={log.id} className="bg-slate-900 p-5 rounded-2xl mb-4 border border-slate-800 shadow-xl">
                        <StyledView className="flex-row justify-between items-center mb-3">
                            <StyledView className="flex-row items-center">
                                <User size={12} color="#10b981" style={{ marginRight: 6 }} />
                                <StyledText className="text-emerald-400 font-black text-xs uppercase tracking-tighter">{log.actor}</StyledText>
                            </StyledView>
                            <StyledText className="text-gray-600 text-[9px] font-mono font-bold">{new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</StyledText>
                        </StyledView>

                        <StyledView className="flex-row items-center gap-2 mb-3">
                            <StyledView className={`px-2 py-0.5 rounded-full border ${log.action.includes('Delete') ? 'bg-red-900/40 border-red-500/20' : 'bg-blue-900/40 border-blue-500/20'}`}>
                                <StyledText className={`text-[9px] font-black uppercase tracking-tighter ${log.action.includes('Delete') ? 'text-red-400' : 'text-blue-400'}`}>{log.action}</StyledText>
                            </StyledView>
                            <StyledView className="flex-row items-center bg-slate-800/50 px-2 py-0.5 rounded border border-slate-700/50">
                                <Shield size={10} color="#64748b" style={{ marginRight: 5 }} />
                                <StyledText className="text-gray-400 text-[10px] font-mono" numberOfLines={1}>{log.target}</StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledView className="bg-black/20 p-3 rounded-xl border border-slate-800/40">
                            <StyledText className="text-gray-500 text-xs italic font-medium leading-5">"{log.details}"</StyledText>
                        </StyledView>
                    </StyledView>
                )) : (
                    <StyledView className="py-20 items-center border border-dashed border-slate-800 rounded-3xl mt-4">
                        <History size={48} color="#1e293b" />
                        <StyledText className="text-gray-500 mt-4 font-bold">No matching audit events.</StyledText>
                    </StyledView>
                )}
                <StyledView className="h-20" />
            </StyledScrollView>
        </StyledView>
    );
}
