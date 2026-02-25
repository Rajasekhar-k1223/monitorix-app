import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function PoliciesScreen() {
    const [policies, setPolicies] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation<any>();

    const fetchPolicies = async () => {
        try {
            // Default tenantId to 1 for now if not found, matching frontend
            const userJson = await EncryptedStorage.getItem('user_info');
            const user = userJson ? JSON.parse(userJson) : null;
            const tenantId = user?.tenantId || 1;

            const res = await api.get(`/api/policies?tenantId=${tenantId}`);
            if (res.data) {setPolicies(res.data);}
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleDelete = (id: number) => {
        Alert.alert(
            'Delete Policy',
            'Are you sure you want to delete this policy?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const res = await api.delete(`/api/policies/${id}`);
                            if (res.status === 200 || res.status === 204) {
                                fetchPolicies(); // Refresh list
                            } else {
                                Alert.alert('Error', 'Failed to delete policy');
                            }
                        } catch (e) {
                            console.error(e);
                            Alert.alert('Error', 'Failed to delete policy');
                        }
                    },
                },
            ]
        );
    };

    useEffect(() => {
        fetchPolicies();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchPolicies();
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Policies</StyledText>
                <StyledTouchableOpacity onPress={() => navigation.navigate('PolicyForm')}>
                    <StyledText className="text-emerald-400 font-bold text-2xl">+</StyledText>
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledText className="text-white text-center mt-10">Loading...</StyledText>
                ) : policies.map(policy => (
                    <StyledView key={policy.id} className="bg-slate-800 p-4 rounded-xl mb-4 border border-slate-700">
                        <StyledView className="flex-row justify-between items-start mb-2">
                            <StyledView className="flex-1 mr-2">
                                <StyledText className="text-white font-bold text-lg">{policy.name}</StyledText>
                            </StyledView>
                            <StyledView className={`px-2 py-1 rounded ${policy.isActive ? 'bg-green-900/50' : 'bg-gray-700'}`}>
                                <StyledText className={`text-xs font-bold ${policy.isActive ? 'text-green-400' : 'text-gray-400'}`}>
                                    {policy.isActive ? 'ACTIVE' : 'DISABLED'}
                                </StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledText className="text-gray-400 text-xs mb-1">Action: <StyledText className="text-red-400 font-bold">{policy.actions}</StyledText></StyledText>

                        {/* Rules Preview */}
                        <StyledView className="bg-slate-900 p-2 rounded mt-2 mb-3">
                            <StyledText className="text-gray-500 text-xs font-mono" numberOfLines={3}>
                                {policy.rulesJson}
                            </StyledText>
                        </StyledView>

                        <StyledView className="flex-row justify-end border-t border-slate-700 pt-3 gap-4">
                            <StyledTouchableOpacity onPress={() => navigation.navigate('PolicyForm' as never, { policyId: policy.id, initialData: policy } as never)}>
                                <StyledText className="text-blue-400 font-bold text-xs">Edit</StyledText>
                            </StyledTouchableOpacity>
                            <StyledTouchableOpacity onPress={() => handleDelete(policy.id)}>
                                <StyledText className="text-red-500 font-bold text-xs">Delete</StyledText>
                            </StyledTouchableOpacity>
                        </StyledView>
                    </StyledView>
                ))}
            </StyledScrollView>
        </StyledView>
    );
}
