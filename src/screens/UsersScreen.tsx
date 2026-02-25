import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, TextInput } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Users, Search, Shield, User } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);

export default function UsersScreen() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const navigation = useNavigation<any>();

    const fetchUsers = async () => {
        try {
            const res = await api.get('/api/users');
            if (res.data) {
                setUsers(res.data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchUsers();
    };

    const filteredUsers = users.filter(u =>
        (u.username?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (u.role?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'SuperAdmin': return 'bg-purple-900/50 text-purple-300 border-purple-800';
            case 'TenantAdmin': return 'bg-blue-900/50 text-blue-300 border-blue-800';
            default: return 'bg-slate-700 text-slate-300 border-slate-600';
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Users & Privileges</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Search Bar */}
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledView className="flex-row items-center bg-slate-800 rounded-lg border border-slate-700 px-3">
                    <Search size={18} color="#94a3b8" />
                    <StyledTextInput
                        placeholder="Search users by name or role..."
                        placeholderTextColor="#94a3b8"
                        className="flex-1 text-white p-3 h-12"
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
                            <StyledView key={i} className="bg-slate-800 p-4 rounded-xl mb-3 border border-slate-700 flex-row items-center">
                                <Skeleton width={48} height={48} borderRadius={24} className="mr-4" />
                                <StyledView className="flex-1">
                                    <Skeleton width="60%" height={20} className="mb-2" />
                                    <Skeleton width="30%" height={12} />
                                </StyledView>
                            </StyledView>
                        ))}
                    </StyledView>
                ) : filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                        <StyledView key={user.id} className="bg-slate-800 p-4 rounded-xl mb-3 border border-slate-700 flex-row items-center">
                            {/* Avatar */}
                            <StyledView className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 items-center justify-center mr-4 border border-blue-500/30">
                                <StyledText className="text-white font-bold text-lg">
                                    {(user.username || '?').charAt(0).toUpperCase()}
                                </StyledText>
                            </StyledView>

                            {/* Details */}
                            <StyledView className="flex-1">
                                <StyledText className="text-white font-bold text-base mb-1">{user.username}</StyledText>
                                <StyledView className="flex-row items-center">
                                    <Shield size={12} color="#64748b" style={{ marginRight: 4 }} />
                                    <StyledView className={`px-2 py-0.5 rounded border ${getRoleColor(user.role)}`}>
                                        <StyledText className={`text-[10px] font-bold ${getRoleColor(user.role).split(' ')[1]}`}>
                                            {(user.role || 'User').toUpperCase()}
                                        </StyledText>
                                    </StyledView>
                                </StyledView>
                            </StyledView>

                            {/* Tenant Info */}
                            <StyledView className="items-end">
                                <StyledText className="text-gray-500 text-[10px] uppercase tracking-wider mb-1">TENANT</StyledText>
                                <StyledText className="text-gray-300 text-xs font-mono">
                                    {user.tenantName || (user.tenantId ? `ID: ${user.tenantId}` : 'GLOBAL')}
                                </StyledText>
                            </StyledView>
                        </StyledView>
                    ))
                ) : (
                    <StyledView className="items-center justify-center mt-20 opacity-50">
                        <User size={48} color="#475569" />
                        <StyledText className="text-gray-500 mt-4">No users found.</StyledText>
                    </StyledView>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
