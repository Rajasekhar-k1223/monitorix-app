import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { CreditCard, Check, Zap, AlertTriangle, TrendingUp } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface BillingInfo {
    TenantId: number;
    Plan: string;
    AgentLimit: number;
    AgentCount?: number; // Might need to fetch separately or update API
    NextBillingDate: string;
    AmountDue: number;
}

export default function BillingScreen() {
    const { user } = useAuth();
    const [info, setInfo] = useState<BillingInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [upgrading, setUpgrading] = useState(false);
    const navigation = useNavigation<any>();

    const fetchBilling = async () => {
        try {
            const res = await api.get('/api/billing');
            const data = res.data;
            setInfo(data);
        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Failed to load billing information.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchBilling();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchBilling();
    };

    const handleUpgrade = async (newPlan: string) => {
        if (info?.Plan === newPlan) return;

        Alert.alert(
            "Upgrade Plan",
            `Are you sure you want to upgrade to ${newPlan}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Upgrade",
                    onPress: async () => {
                        setUpgrading(true);
                        try {
                            await api.post('/api/billing/upgrade', { NewPlan: newPlan });
                            Alert.alert("Success", `Plan upgraded to ${newPlan}!`);
                            fetchBilling();
                        } catch (e) {
                            Alert.alert("Error", "Upgrade failed.");
                        } finally {
                            setUpgrading(false);
                        }
                    }
                }
            ]
        );
    };

    if (loading && !refreshing) {
        return (
            <StyledView className="flex-1 bg-slate-950 items-center justify-center">
                <ActivityIndicator color="#3b82f6" size="large" />
                <StyledText className="text-gray-500 mt-4">Loading billing details...</StyledText>
            </StyledView>
        );
    }

    const usagePercent = info ? Math.min(((info.AgentCount || 0) / info.AgentLimit) * 100, 100) : 0;

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Billing</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Usage Card */}
                <StyledView className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl mb-6">
                    <StyledView className="flex-row justify-between items-center mb-4">
                        <StyledView className="flex-row items-center">
                            <TrendingUp size={20} color="#3b82f6" />
                            <StyledText className="text-white font-bold ml-2 text-lg">Usage Overview</StyledText>
                        </StyledView>
                        <StyledView className="bg-blue-900/40 px-2 py-1 rounded">
                            <StyledText className="text-blue-400 text-xs font-bold">{info?.Plan}</StyledText>
                        </StyledView>
                    </StyledView>

                    <StyledView className="flex-row justify-between items-end mb-2">
                        <StyledText className="text-gray-400 text-sm">Deployed Agents</StyledText>
                        <StyledText className="text-white font-bold">{info?.AgentCount} / {info?.AgentLimit}</StyledText>
                    </StyledView>

                    <StyledView className="w-full bg-slate-800 h-3 rounded-full overflow-hidden mb-2">
                        <StyledView
                            className={`h-full ${usagePercent > 90 ? 'bg-red-500' : 'bg-blue-500'}`}
                            style={{ width: `${usagePercent}%` }}
                        />
                    </StyledView>

                    {usagePercent > 90 && (
                        <StyledView className="flex-row items-center mt-2">
                            <AlertTriangle size={14} color="#ef4444" />
                            <StyledText className="text-red-400 text-xs ml-1 font-bold">Limit approaching. Upgrade now.</StyledText>
                        </StyledView>
                    )}

                    <StyledView className="mt-4 pt-4 border-t border-slate-800 flex-row justify-between">
                        <StyledView>
                            <StyledText className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">Amount Due</StyledText>
                            <StyledText className="text-white font-mono text-xl">${info?.AmountDue}/mo</StyledText>
                        </StyledView>
                        <StyledView className="items-end">
                            <StyledText className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">Next Billing</StyledText>
                            <StyledText className="text-white text-sm">{info ? new Date(info.NextBillingDate).toLocaleDateString() : '-'}</StyledText>
                        </StyledView>
                    </StyledView>
                </StyledView>

                {/* Plans */}
                <StyledText className="text-white font-bold text-lg mb-4">Available Plans</StyledText>

                <PlanOption
                    title="Starter"
                    price="$0/mo"
                    features={['Up to 5 Agents', 'Basic Monitoring', '7-Day Retention']}
                    isCurrent={info?.Plan === 'Starter'}
                    onPress={() => handleUpgrade('Starter')}
                    disabled={upgrading}
                />

                <PlanOption
                    title="Pro"
                    price="$49.99/mo"
                    features={['Up to 50 Agents', 'Real-time Live Screen', '30-Day Retention', 'Priority Support']}
                    isCurrent={info?.Plan === 'Pro'}
                    isPopular
                    onPress={() => handleUpgrade('Pro')}
                    disabled={upgrading}
                />

                <PlanOption
                    title="Enterprise"
                    price="$299.99/mo"
                    features={['Up to 1000 Agents', 'Unlimited Retention', 'Dedicated Support', 'AI Analysis']}
                    isCurrent={info?.Plan === 'Enterprise'}
                    onPress={() => handleUpgrade('Enterprise')}
                    disabled={upgrading}
                />

                <StyledView className="h-10" />
            </StyledScrollView>
        </StyledView>
    );
}

function PlanOption({ title, price, features, isCurrent, isPopular, onPress, disabled }: any) {
    return (
        <StyledView className={`bg-slate-900 rounded-xl p-5 border mb-4 ${isCurrent ? 'border-green-500' : 'border-slate-800'} ${isPopular && !isCurrent ? 'border-blue-500/30' : ''}`}>
            {isPopular && !isCurrent && (
                <StyledView className="absolute -top-2 -right-2 bg-blue-600 px-2 py-1 rounded flex-row items-center">
                    <StyledText className="text-white text-[8px] font-bold uppercase">Popular</StyledText>
                </StyledView>
            )}

            <StyledView className="flex-row justify-between items-start mb-4">
                <StyledView>
                    <StyledText className="text-white font-bold text-lg">{title}</StyledText>
                    <StyledText className="text-gray-400 font-mono text-sm">{price}</StyledText>
                </StyledView>
                {isCurrent && (
                    <StyledView className="bg-green-900/40 px-2 py-1 rounded-full flex-row items-center">
                        <Check size={12} color="#22c55e" />
                        <StyledText className="text-green-500 text-[10px] font-bold ml-1 uppercase">Current</StyledText>
                    </StyledView>
                )}
            </StyledView>

            <StyledView className="mb-6">
                {features.map((f: string, i: number) => (
                    <StyledView key={i} className="flex-row items-center mb-2">
                        <Check size={14} color="#64748b" />
                        <StyledText className="text-gray-400 text-xs ml-2">{f}</StyledText>
                    </StyledView>
                ))}
            </StyledView>

            {!isCurrent && (
                <StyledTouchableOpacity
                    className="bg-blue-600 p-3 rounded-lg items-center justify-center flex-row shadow-lg active:bg-blue-700"
                    onPress={onPress}
                    disabled={disabled}
                >
                    <Zap size={16} color="white" />
                    <StyledText className="text-white font-bold ml-2">Upgrade Now</StyledText>
                </StyledTouchableOpacity>
            )}
        </StyledView>
    );
}
