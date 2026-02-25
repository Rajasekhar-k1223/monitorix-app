import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Switch, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation, useRoute } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';
import { Plus, Trash2, Shield, List, Globe, Smartphone, Save } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTextInput = styled(TextInput);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledActivityIndicator = styled(ActivityIndicator);

export default function PolicyFormScreen() {
    const navigation = useNavigation();
    const route = useRoute<any>();
    const { policyId, initialData } = route.params || {};
    const isEditing = !!policyId;

    const [name, setName] = useState('');
    const [actions, setActions] = useState('Block');
    const [isActive, setIsActive] = useState(true);

    // Dynamic List States
    const [rules, setRules] = useState<any[]>([]);
    const [blockedApps, setBlockedApps] = useState<string[]>([]);
    const [blockedWebsites, setBlockedWebsites] = useState<string[]>([]);

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setActions(initialData.actions);
            setIsActive(initialData.isActive);
            try {
                setRules(JSON.parse(initialData.rulesJson || '[]'));
                setBlockedApps(JSON.parse(initialData.blockedAppsJson || '[]'));
                setBlockedWebsites(JSON.parse(initialData.blockedWebsitesJson || '[]'));
            } catch (e) {
                console.error('JSON Parse error', e);
            }
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Validation Error', 'Policy Name is required.');
            return;
        }

        setLoading(true);
        try {
            const userJson = await EncryptedStorage.getItem('user_info');
            const user = userJson ? JSON.parse(userJson) : null;
            const tenantId = user?.tenantId || 1;

            const payload = {
                name,
                actions,
                isActive,
                rulesJson: JSON.stringify(rules),
                blockedAppsJson: JSON.stringify(blockedApps),
                blockedWebsitesJson: JSON.stringify(blockedWebsites),
                tenantId,
            };

            if (isEditing) {
                await api.put(`/api/policies/${policyId}`, payload);
                Alert.alert('Success', 'Policy updated successfully');
            } else {
                await api.post('/api/policies', payload);
                Alert.alert('Success', 'Policy created successfully');
            }
            navigation.goBack();
        } catch (e: any) {
            console.error('Save error', e);
            Alert.alert('Error', e.response?.data?.detail || 'Failed to save policy.');
        } finally {
            setLoading(false);
        }
    };

    const addItem = (type: 'rule' | 'app' | 'site') => {
        if (type === 'rule') setRules([...rules, { pattern: '', sensitivity: 'high' }]);
        if (type === 'app') setBlockedApps([...blockedApps, '']);
        if (type === 'site') setBlockedWebsites([...blockedWebsites, '']);
    };

    const removeItem = (type: 'rule' | 'app' | 'site', index: number) => {
        if (type === 'rule') setRules(rules.filter((_, i) => i !== index));
        if (type === 'app') setBlockedApps(blockedApps.filter((_, i) => i !== index));
        if (type === 'site') setBlockedWebsites(blockedWebsites.filter((_, i) => i !== index));
    };

    const updateItem = (type: 'rule' | 'app' | 'site', index: number, value: any) => {
        if (type === 'rule') {
            const newRules = [...rules];
            newRules[index] = { ...newRules[index], ...value };
            setRules(newRules);
        }
        if (type === 'app') {
            const newApps = [...blockedApps];
            newApps[index] = value;
            setBlockedApps(newApps);
        }
        if (type === 'site') {
            const newSites = [...blockedWebsites];
            newSites[index] = value;
            setBlockedWebsites(newSites);
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">Cancel</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">{isEditing ? 'Edit Policy' : 'New Policy'}</StyledText>
                <StyledTouchableOpacity onPress={handleSave} disabled={loading}>
                    <StyledView className="bg-green-600 px-4 py-2 rounded-lg flex-row items-center">
                        <Save size={16} color="white" style={{ marginRight: 6 }} />
                        <StyledText className="text-white font-bold">Save</StyledText>
                    </StyledView>
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 16 }}>
                {loading && <StyledActivityIndicator size="large" color="#4f46e5" className="mb-4" />}

                {/* Base Details */}
                <StyledView className="bg-slate-900 rounded-2xl p-5 border border-slate-800 mb-6">
                    <StyledView className="flex-row items-center mb-4">
                        <Shield size={20} color="#3b82f6" style={{ marginRight: 8 }} />
                        <StyledText className="text-white font-bold text-lg">General Settings</StyledText>
                    </StyledView>

                    <StyledView className="mb-4">
                        <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Policy Name</StyledText>
                        <StyledTextInput
                            value={name}
                            onChangeText={setName}
                            className="bg-slate-800 text-white p-3 rounded-xl border border-slate-700 font-bold"
                            placeholder="e.g. Strict DLP Policy"
                            placeholderTextColor="#64748b"
                        />
                    </StyledView>

                    <StyledView className="flex-row items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700 mb-4">
                        <StyledText className="text-white font-bold">Policy Active</StyledText>
                        <Switch
                            value={isActive}
                            onValueChange={setIsActive}
                            trackColor={{ false: '#334155', true: '#059669' }}
                            thumbColor={isActive ? '#fff' : '#94a3b8'}
                        />
                    </StyledView>

                    <StyledView>
                        <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Penalty Action</StyledText>
                        <StyledTextInput
                            value={actions}
                            onChangeText={setActions}
                            className="bg-slate-800 text-white p-3 rounded-xl border border-slate-700"
                            placeholder="Block, Alert"
                            placeholderTextColor="#64748b"
                        />
                    </StyledView>
                </StyledView>

                {/* Blocked Apps Builder */}
                <StyledView className="bg-slate-900 rounded-2xl p-5 border border-slate-800 mb-6">
                    <StyledView className="flex-row items-center justify-between mb-4">
                        <StyledView className="flex-row items-center">
                            <Smartphone size={20} color="#a855f7" style={{ marginRight: 8 }} />
                            <StyledText className="text-white font-bold text-lg">Blocked Apps</StyledText>
                        </StyledView>
                        <StyledTouchableOpacity onPress={() => addItem('app')} className="bg-slate-800 p-1.5 rounded-lg border border-slate-700">
                            <Plus size={18} color="#a855f7" />
                        </StyledTouchableOpacity>
                    </StyledView>

                    {blockedApps.length === 0 ? (
                        <StyledText className="text-gray-500 text-center italic text-xs py-4">No apps blocked yet.</StyledText>
                    ) : blockedApps.map((app, idx) => (
                        <StyledView key={idx} className="flex-row gap-2 mb-2">
                            <StyledTextInput
                                value={app}
                                onChangeText={(val) => updateItem('app', idx, val)}
                                className="flex-1 bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 text-sm"
                                placeholder="e.g. facebook.exe"
                                placeholderTextColor="#475569"
                            />
                            <StyledTouchableOpacity onPress={() => removeItem('app', idx)} className="bg-red-900/30 p-2 rounded-lg border border-red-900/50 justify-center">
                                <Trash2 size={16} color="#ef4444" />
                            </StyledTouchableOpacity>
                        </StyledView>
                    ))}
                </StyledView>

                {/* Blocked Websites Builder */}
                <StyledView className="bg-slate-900 rounded-2xl p-5 border border-slate-800 mb-6">
                    <StyledView className="flex-row items-center justify-between mb-4">
                        <StyledView className="flex-row items-center">
                            <Globe size={20} color="#fbbf24" style={{ marginRight: 8 }} />
                            <StyledText className="text-white font-bold text-lg">Blocked Websites</StyledText>
                        </StyledView>
                        <StyledTouchableOpacity onPress={() => addItem('site')} className="bg-slate-800 p-1.5 rounded-lg border border-slate-700">
                            <Plus size={18} color="#fbbf24" />
                        </StyledTouchableOpacity>
                    </StyledView>

                    {blockedWebsites.length === 0 ? (
                        <StyledText className="text-gray-500 text-center italic text-xs py-4">No websites blocked yet.</StyledText>
                    ) : blockedWebsites.map((site, idx) => (
                        <StyledView key={idx} className="flex-row gap-2 mb-2">
                            <StyledTextInput
                                value={site}
                                onChangeText={(val) => updateItem('site', idx, val)}
                                className="flex-1 bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 text-sm"
                                placeholder="e.g. gambling.com"
                                placeholderTextColor="#475569"
                            />
                            <StyledTouchableOpacity onPress={() => removeItem('site', idx)} className="bg-red-900/30 p-2 rounded-lg border border-red-900/50 justify-center">
                                <Trash2 size={16} color="#ef4444" />
                            </StyledTouchableOpacity>
                        </StyledView>
                    ))}
                </StyledView>

                {/* Regex Rules Builder */}
                <StyledView className="bg-slate-900 rounded-2xl p-5 border border-slate-800 mb-10">
                    <StyledView className="flex-row items-center justify-between mb-4">
                        <StyledView className="flex-row items-center">
                            <List size={20} color="#ec4899" style={{ marginRight: 8 }} />
                            <StyledText className="text-white font-bold text-lg">DLP Patterns</StyledText>
                        </StyledView>
                        <StyledTouchableOpacity onPress={() => addItem('rule')} className="bg-slate-800 p-1.5 rounded-lg border border-slate-700">
                            <Plus size={18} color="#ec4899" />
                        </StyledTouchableOpacity>
                    </StyledView>

                    {rules.length === 0 ? (
                        <StyledText className="text-gray-500 text-center italic text-xs py-4">No regex rules defined.</StyledText>
                    ) : rules.map((rule, idx) => (
                        <StyledView key={idx} className="bg-slate-800 p-3 rounded-xl border border-slate-700 mb-3">
                            <StyledView className="flex-row justify-between mb-2">
                                <StyledText className="text-gray-500 text-[10px] font-bold uppercase">Regex Pattern</StyledText>
                                <StyledTouchableOpacity onPress={() => removeItem('rule', idx)}>
                                    <Trash2 size={14} color="#ef4444" />
                                </StyledTouchableOpacity>
                            </StyledView>
                            <StyledTextInput
                                value={rule.pattern}
                                onChangeText={(val) => updateItem('rule', idx, { pattern: val })}
                                className="bg-slate-900 text-green-400 px-3 py-2 rounded-lg border border-slate-700 text-xs font-mono mb-2"
                                placeholder="e.g. [0-9]{16}"
                                placeholderTextColor="#334155"
                            />
                            <StyledView className="flex-row items-center justify-between">
                                <StyledText className="text-gray-500 text-[10px] font-bold uppercase">Sensitivity</StyledText>
                                <StyledView className="flex-row gap-2">
                                    {['low', 'medium', 'high'].map(s => (
                                        <StyledTouchableOpacity
                                            key={s}
                                            onPress={() => updateItem('rule', idx, { sensitivity: s })}
                                            className={`px-2 py-0.5 rounded border ${rule.sensitivity === s ? 'bg-indigo-900/50 border-indigo-500' : 'bg-slate-900 border-slate-800'}`}
                                        >
                                            <StyledText className={`text-[8px] font-bold ${rule.sensitivity === s ? 'text-indigo-300' : 'text-gray-600'}`}>
                                                {s.toUpperCase()}
                                            </StyledText>
                                        </StyledTouchableOpacity>
                                    ))}
                                </StyledView>
                            </StyledView>
                        </StyledView>
                    ))}
                </StyledView>

            </StyledScrollView>
        </StyledView>
    );
}
