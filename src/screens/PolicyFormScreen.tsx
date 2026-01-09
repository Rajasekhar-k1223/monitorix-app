import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Switch, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation, useRoute } from '@react-navigation/native';
import EncryptedStorage from 'react-native-encrypted-storage';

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
    const [rulesJson, setRulesJson] = useState('[]');
    const [blockedAppsJson, setBlockedAppsJson] = useState('[]');
    const [blockedWebsitesJson, setBlockedWebsitesJson] = useState('[]');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setActions(initialData.actions);
            setIsActive(initialData.isActive);
            setRulesJson(initialData.rulesJson || '[]');
            setBlockedAppsJson(initialData.blockedAppsJson || '[]');
            setBlockedWebsitesJson(initialData.blockedWebsitesJson || '[]');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert("Validation Error", "Policy Name is required.");
            return;
        }

        // Validate JSON fields
        try {
            JSON.parse(rulesJson);
            JSON.parse(blockedAppsJson);
            JSON.parse(blockedWebsitesJson);
        } catch (e) {
            Alert.alert("Validation Error", "One of the JSON fields is invalid. Please check syntax.");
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
                rulesJson,
                blockedAppsJson,
                blockedWebsitesJson,
                tenantId
            };

            if (isEditing) {
                await api.put(`/api/policies/${policyId}`, payload);
                Alert.alert("Success", "Policy updated successfully");
            } else {
                await api.post('/api/policies', payload);
                Alert.alert("Success", "Policy created successfully");
            }
            navigation.goBack();
        } catch (e: any) {
            console.error("Save error", e);
            Alert.alert("Error", e.response?.data?.detail || "Failed to save policy.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">Cancel</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">{isEditing ? 'Edit Policy' : 'New Policy'}</StyledText>
                <StyledTouchableOpacity onPress={handleSave} disabled={loading}>
                    <StyledText className={`font-bold ${loading ? 'text-gray-500' : 'text-green-400'}`}>Save</StyledText>
                </StyledTouchableOpacity>
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 16 }}>
                {loading && <StyledActivityIndicator size="large" color="#4f46e5" className="mb-4" />}

                <StyledView className="mb-4">
                    <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Policy Name</StyledText>
                    <StyledTextInput
                        value={name}
                        onChangeText={setName}
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700 font-bold text-lg"
                        placeholder="e.g. Strict DLP"
                        placeholderTextColor="#64748b"
                    />
                </StyledView>

                <StyledView className="mb-4 flex-row items-center justify-between bg-slate-800 p-3 rounded-lg border border-slate-700">
                    <StyledText className="text-white font-bold">Policy Active</StyledText>
                    <Switch
                        value={isActive}
                        onValueChange={setIsActive}
                        trackColor={{ false: "#334155", true: "#059669" }}
                        thumbColor={isActive ? "#fff" : "#94a3b8"}
                    />
                </StyledView>

                <StyledView className="mb-4">
                    <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Actions (Comma separated)</StyledText>
                    <StyledTextInput
                        value={actions}
                        onChangeText={setActions}
                        className="bg-slate-800 text-white p-3 rounded-lg border border-slate-700"
                        placeholder="Block, Alert, Log"
                        placeholderTextColor="#64748b"
                    />
                </StyledView>

                <StyledView className="mb-4">
                    <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Blocked Apps (JSON)</StyledText>
                    <StyledTextInput
                        value={blockedAppsJson}
                        onChangeText={setBlockedAppsJson}
                        multiline
                        textAlignVertical="top"
                        className="bg-slate-900 text-green-400 p-3 rounded-lg border border-slate-700 h-24 font-mono text-xs"
                    />
                </StyledView>

                <StyledView className="mb-4">
                    <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Blocked Websites (JSON)</StyledText>
                    <StyledTextInput
                        value={blockedWebsitesJson}
                        onChangeText={setBlockedWebsitesJson}
                        multiline
                        textAlignVertical="top"
                        className="bg-slate-900 text-green-400 p-3 rounded-lg border border-slate-700 h-24 font-mono text-xs"
                    />
                </StyledView>

                <StyledView className="mb-8">
                    <StyledText className="text-gray-400 text-xs mb-1 uppercase font-bold">Regex Rules (JSON)</StyledText>
                    <StyledTextInput
                        value={rulesJson}
                        onChangeText={setRulesJson}
                        multiline
                        textAlignVertical="top"
                        className="bg-slate-900 text-green-400 p-3 rounded-lg border border-slate-700 h-32 font-mono text-xs"
                    />
                    <StyledText className="text-gray-500 text-[10px] mt-1">
                        {'Format: [{"pattern": "confidential", "sensitivity": "high"}]'}
                    </StyledText>
                </StyledView>

            </StyledScrollView>
        </StyledView>
    );
}
