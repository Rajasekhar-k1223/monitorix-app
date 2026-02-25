import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator, Switch } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { Server, Shield, List, Key, Save, Trash2, Search, RotateCcw } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);

type Tab = 'Settings' | 'Thesaurus' | 'HashBank';

export default function CentralServerScreen() {
    const [activeTab, setActiveTab] = useState<Tab>('Settings');
    const navigation = useNavigation<any>();

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Central Server</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            {/* Tabs */}
            <StyledView className="flex-row bg-slate-900 border-b border-gray-800">
                {(['Settings', 'Thesaurus', 'HashBank'] as Tab[]).map((tab) => (
                    <StyledTouchableOpacity
                        key={tab}
                        onPress={() => setActiveTab(tab)}
                        className={`flex-1 py-3 items-center border-b-2 ${activeTab === tab ? 'border-blue-500' : 'border-transparent'}`}
                    >
                        <StyledText className={`text-sm font-bold ${activeTab === tab ? 'text-blue-400' : 'text-gray-500'}`}>
                            {tab === 'HashBank' ? 'Hash Bank' : tab}
                        </StyledText>
                    </StyledTouchableOpacity>
                ))}
            </StyledView>

            {/* Tab Content */}
            <StyledView className="flex-1">
                {activeTab === 'Settings' && <SettingsTab />}
                {activeTab === 'Thesaurus' && <ThesaurusTab />}
                {activeTab === 'HashBank' && <HashBankTab />}
            </StyledView>
        </StyledView>
    );
}

function SettingsTab() {
    const [settings, setSettings] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const fetchSettings = async () => {
        try {
            const res = await api.get('/api/system/settings');
            setSettings(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load system settings.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            const payload = Object.entries(settings).flatMap(([category, items]: [string, any]) =>
                items.map((item: any) => ({
                    Key: item.Key,
                    Value: item.Value,
                    Category: category,
                    Description: item.Description,
                }))
            );
            await api.post('/api/system/settings', payload);
            Alert.alert('Success', 'Settings updated successfully.');
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to save settings.');
        } finally {
            setSaving(false);
        }
    };

    const updateSetting = (category: string, key: string, value: string) => {
        setSettings((prev: any) => ({
            ...prev,
            [category]: prev[category].map((item: any) =>
                item.Key === key ? { ...item, Value: value } : item
            ),
        }));
    };

    if (loading) {return <StyledView className="flex-1 items-center justify-center"><ActivityIndicator color="#3b82f6" /></StyledView>;}

    return (
        <StyledScrollView className="flex-1 p-4">
            {Object.entries(settings).map(([category, items]: [string, any]) => (
                <StyledView key={category} className="mb-6">
                    <StyledView className="flex-row items-center mb-3">
                        {category === 'General' ? <Server size={18} color="#94a3b8" /> : <Shield size={18} color="#ef4444" />}
                        <StyledText className="text-gray-400 font-bold ml-2 uppercase tracking-wider">{category} Settings</StyledText>
                    </StyledView>
                    <StyledView className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                        {items.map((item: any) => (
                            <StyledView key={item.Key} className="mb-4">
                                <StyledText className="text-gray-300 text-sm mb-1">{item.Description || item.Key}</StyledText>
                                {item.Key === 'EnableGlobalLockdown' ? (
                                    <StyledView className="flex-row justify-between items-center">
                                        <StyledText className="text-gray-500 text-xs">Restrict all agent connections</StyledText>
                                        <Switch
                                            value={item.Value === 'true'}
                                            onValueChange={(val) => updateSetting(category, item.Key, val.toString())}
                                            trackColor={{ false: '#334155', true: '#ef4444' }}
                                        />
                                    </StyledView>
                                ) : (
                                    <StyledTextInput
                                        className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-white"
                                        value={item.Value}
                                        onChangeText={(val) => updateSetting(category, item.Key, val)}
                                        placeholder={`Enter ${item.Key}`}
                                        placeholderTextColor="#475569"
                                    />
                                )}
                            </StyledView>
                        ))}
                    </StyledView>
                </StyledView>
            ))}
            <StyledTouchableOpacity
                className="bg-blue-600 p-4 rounded-xl flex-row items-center justify-center shadow-lg active:bg-blue-700 mb-10"
                onPress={handleSave}
                disabled={saving}
            >
                {saving ? <ActivityIndicator color="white" size="small" /> : (
                    <>
                        <Save size={20} color="white" />
                        <StyledText className="text-white font-bold ml-2">Save All Changes</StyledText>
                    </>
                )}
            </StyledTouchableOpacity>
        </StyledScrollView>
    );
}

function ThesaurusTab() {
    const [entries, setEntries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchEntries = async () => {
        try {
            const res = await api.get('/api/thesaurus');
            setEntries(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEntries();
    }, []);

    const handleDelete = async (id: number) => {
        Alert.alert(
            'Delete Entry',
            'Are you sure you want to delete this thesaurus entry?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.delete(`/api/thesaurus/${id}`);
                            setEntries(prev => prev.filter(e => e.id !== id));
                        } catch (e) {
                            Alert.alert('Error', 'Failed to delete entry.');
                        }
                    },
                },
            ]
        );
    };

    const filtered = entries.filter(e =>
        e.keyword.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <StyledView className="flex-1">
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledView className="flex-row items-center bg-slate-800 rounded-lg border border-slate-700 px-3 h-12">
                    <Search size={18} color="#94a3b8" />
                    <StyledTextInput
                        placeholder="Search keywords..."
                        placeholderTextColor="#94a3b8"
                        className="flex-1 text-white p-2"
                        value={searchTerm}
                        onChangeText={setSearchTerm}
                    />
                </StyledView>
            </StyledView>
            <StyledScrollView className="flex-1 p-4">
                {loading ? <ActivityIndicator color="#3b82f6" /> : filtered.map(entry => (
                    <StyledView key={entry.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl mb-3 flex-row justify-between items-center">
                        <View className="flex-1">
                            <StyledText className="text-white font-bold text-lg">{entry.keyword}</StyledText>
                            <StyledText className="text-blue-400 text-xs mt-1">{entry.synonyms.join(', ')}</StyledText>
                            <StyledText className="text-gray-600 text-[10px] mt-1 uppercase tracking-tighter">{entry.category}</StyledText>
                        </View>
                        <StyledTouchableOpacity onPress={() => handleDelete(entry.id)} className="p-2">
                            <Trash2 size={18} color="#ef4444" />
                        </StyledTouchableOpacity>
                    </StyledView>
                ))}
            </StyledScrollView>
        </StyledView>
    );
}

function HashBankTab() {
    const [hashes, setHashes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchHashes = async () => {
        try {
            const res = await api.get('/api/hashbank');
            setHashes(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHashes();
    }, []);

    const filtered = hashes.filter(h =>
        h.hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (h.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <StyledView className="flex-1">
            <StyledView className="p-4 bg-slate-900 border-b border-slate-800">
                <StyledView className="flex-row items-center bg-slate-800 rounded-lg border border-slate-700 px-3 h-12">
                    <Search size={18} color="#94a3b8" />
                    <StyledTextInput
                        placeholder="Search file hashes..."
                        placeholderTextColor="#94a3b8"
                        className="flex-1 text-white p-2"
                        value={searchTerm}
                        onChangeText={setSearchTerm}
                    />
                </StyledView>
            </StyledView>
            <StyledScrollView className="flex-1 p-4">
                {loading ? <ActivityIndicator color="#3b82f6" /> : filtered.map(hash => (
                    <StyledView key={hash.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl mb-3">
                        <StyledView className="flex-row justify-between items-start mb-2">
                            <StyledText className="text-blue-400 font-mono text-xs flex-1 mr-2" numberOfLines={1}>{hash.hash}</StyledText>
                            <StyledView className={`px-2 py-0.5 rounded ${hash.reputation === 'Safe' ? 'bg-green-900/40' : 'bg-red-900/40'}`}>
                                <StyledText className={`text-[10px] font-bold ${hash.reputation === 'Safe' ? 'text-green-400' : 'text-red-400'}`}>
                                    {hash.reputation.toUpperCase()}
                                </StyledText>
                            </StyledView>
                        </StyledView>
                        <StyledText className="text-gray-400 text-sm mb-1">{hash.description || 'No description'}</StyledText>
                        <StyledView className="flex-row justify-between">
                            <StyledText className="text-gray-600 text-[10px]">Source: {hash.source}</StyledText>
                            <StyledText className="text-gray-600 text-[10px]">{new Date(hash.createdAt).toLocaleDateString()}</StyledText>
                        </StyledView>
                    </StyledView>
                ))}
            </StyledScrollView>
        </StyledView>
    );
}
