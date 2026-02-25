import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, TextInput, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Share2, Plus, Key, BarChart, ChevronRight } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);

export default function TenantsScreen() {
    const [tenants, setTenants] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [newTenantName, setNewTenantName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const navigation = useNavigation<any>();

    const fetchTenants = async () => {
        try {
            const res = await api.get('/api/tenants');
            if (res.data) {
                setTenants(res.data);
            }
        } catch (e) {
            console.error('Failed to fetch tenants', e);
            Alert.alert('Error', 'Could not load tenants.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchTenants();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchTenants();
    };

    const handleCreateTenant = async () => {
        if (!newTenantName.trim()) {
            Alert.alert('Error', 'Please enter a tenant name.');
            return;
        }

        setIsCreating(true);
        try {
            const res = await api.post('/api/tenants', {
                name: newTenantName,
                plan: 'Starter',
            });
            if (res.status === 200 || res.status === 201) {
                setNewTenantName('');
                Alert.alert('Success', 'Tenant created successfully.');
                fetchTenants();
            }
        } catch (e) {
            console.error('Failed to create tenant', e);
            Alert.alert('Error', 'Could not create tenant.');
        } finally {
            setIsCreating(false);
        }
    };

    const getPlanColor = (plan: string) => {
        switch (plan) {
            case 'Enterprise': return 'bg-purple-900/50 text-purple-300 border-purple-800';
            default: return 'bg-blue-900/50 text-blue-300 border-blue-800';
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Tenants</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Create Tenant Bar */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledView className="flex-row gap-2">
                    <StyledTextInput
                        placeholder="New Tenant Name"
                        placeholderTextColor="#94a3b8"
                        className="flex-1 bg-slate-800 text-white p-3 rounded-lg border border-slate-700 h-12"
                        value={newTenantName}
                        onChangeText={setNewTenantName}
                    />
                    <StyledTouchableOpacity
                        className="bg-blue-600 px-4 items-center justify-center rounded-lg shadow-lg active:bg-blue-700 h-12"
                        onPress={handleCreateTenant}
                        disabled={isCreating}
                    >
                        {isCreating ? (
                            <ActivityIndicator color="white" size="small" />
                        ) : (
                            <Plus size={20} color="white" />
                        )}
                    </StyledTouchableOpacity>
                </StyledView>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledView>
                        {[1, 2, 3].map(i => (
                            <StyledView key={i} className="bg-slate-800 p-4 rounded-xl mb-4 border border-slate-700">
                                <Skeleton width="50%" height={24} className="mb-2" />
                                <Skeleton width="30%" height={12} className="mb-4" />
                                <Skeleton height={50} className="mb-3" />
                                <Skeleton height={30} width="40%" />
                            </StyledView>
                        ))}
                    </StyledView>
                ) : tenants.length > 0 ? (
                    tenants.map(tenant => (
                        <StyledView key={tenant.id} className="bg-slate-800 p-4 rounded-xl mb-4 border border-slate-700">
                            <StyledView className="flex-row justify-between items-start mb-3">
                                <StyledView className="flex-1">
                                    <StyledText className="text-white font-bold text-lg mb-1">{tenant.name}</StyledText>
                                    <StyledText className="text-gray-500 text-xs font-mono uppercase">ID: {tenant.id}</StyledText>
                                </StyledView>
                                <StyledView className={`px-2 py-0.5 rounded border ${getPlanColor(tenant.plan)}`}>
                                    <StyledText className={`text-[10px] font-bold ${getPlanColor(tenant.plan).split(' ')[1]}`}>
                                        {(tenant.plan || 'Starter').toUpperCase()}
                                    </StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50 mb-3">
                                <StyledView className="flex-row items-center mb-1">
                                    <Key size={12} color="#94a3b8" style={{ marginRight: 6 }} />
                                    <StyledText className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">API KEY</StyledText>
                                </StyledView>
                                <StyledText className="text-blue-400 font-mono text-xs select-all" numberOfLines={1}>
                                    {tenant.apiKey || tenant.ApiKey}
                                </StyledText>
                            </StyledView>

                            <StyledTouchableOpacity className="flex-row items-center justify-between py-2 border-t border-slate-700/50 mt-1">
                                <StyledView className="flex-row items-center">
                                    <BarChart size={14} color="#64748b" style={{ marginRight: 8 }} />
                                    <StyledText className="text-gray-400 text-sm">Tenant Config</StyledText>
                                </StyledView>
                                <ChevronRight size={16} color="#475569" />
                            </StyledTouchableOpacity>
                        </StyledView>
                    ))
                ) : (
                    <StyledView className="items-center justify-center mt-20 opacity-50">
                        <Share2 size={48} color="#475569" />
                        <StyledText className="text-gray-500 mt-4">No tenants found.</StyledText>
                    </StyledView>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
