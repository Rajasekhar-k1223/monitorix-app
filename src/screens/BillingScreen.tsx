import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { api } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { CreditCard, Check, Zap, AlertTriangle, TrendingUp, Calendar, ShieldCheck } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface BillingInfo {
    TenantId: number;
    Plan: string;
    AgentLimit: number;
    AgentCount?: number;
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
            Alert.alert('Error', 'Failed to load billing information.');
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
            'Upgrade Plan',
            `Are you sure you want to upgrade to ${newPlan}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Upgrade',
                    onPress: async () => {
                        setUpgrading(true);
                        try {
                            await api.post('/api/billing/upgrade', { NewPlan: newPlan });
                            Alert.alert('Success', `Plan upgraded to ${newPlan}!`);
                            fetchBilling();
                        } catch (e) {
                            Alert.alert('Error', 'Upgrade failed.');
                        } finally {
                            setUpgrading(false);
                        }
                    },
                },
            ]
        );
    };

    const usagePercent = info ? Math.min(((info.AgentCount || 0) / info.AgentLimit) * 100, 100) : 0;

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900 shadow-md">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <StyledText className="text-xl font-bold text-white">Billing & Plan</StyledText>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView
                contentContainerStyle={{ padding: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {loading && !refreshing ? (
                    <StyledView>
                        {/* Usage Skeleton */}
                        <StyledView className="bg-slate-900 rounded-2xl p-6 border border-slate-800 mb-6">
                            <StyledView className="flex-row justify-between mb-6">
                                <Skeleton width={120} height={20} />
                                <Skeleton width={60} height={20} borderRadius={4} />
                            </StyledView>
                            <Skeleton width="100%" height={12} borderRadius={6} className="mb-4" />
                            <StyledView className="flex-row justify-between mt-4">
                                <Skeleton width={80} height={30} />
                                <Skeleton width={80} height={30} />
                            </StyledView>
                        </StyledView>

                        {/* Plans Skeleton */}
                        <Skeleton width={100} height={18} className="mb-4" />
                        {[1, 2].map(i => (
                            <StyledView key={i} className="bg-slate-900 rounded-xl p-5 border border-slate-800 mb-4 h-48">
                                <StyledView className="flex-row justify-between mb-4">
                                    <Skeleton width={100} height={20} />
                                    <Skeleton width={40} height={20} />
                                </StyledView>
                                <Skeleton width="80%" height={12} className="mb-2" />
                                <Skeleton width="60%" height={12} className="mb-6" />
                                <Skeleton width="100%" height={40} borderRadius={8} />
                            </StyledView>
                        ))}
                    </StyledView>
                ) : (
                    <>
                        {/* Usage Card */}
                        <StyledView className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-2xl mb-6 relative overflow-hidden">
                            <StyledView className="absolute -top-10 -right-10 opacity-5">
                                <CreditCard size={150} color="#3b82f6" />
                            </StyledView>

                            <StyledView className="flex-row justify-between items-center mb-6">
                                <StyledView className="flex-row items-center">
                                    <TrendingUp size={20} color="#3b82f6" />
                                    <StyledText className="text-white font-bold ml-2 text-lg">Managed Assets</StyledText>
                                </StyledView>
                                <StyledView className="bg-blue-900/40 px-3 py-1 rounded-full border border-blue-500/30">
                                    <StyledText className="text-blue-400 text-xs font-black uppercase tracking-tighter">{info?.Plan}</StyledText>
                                </StyledView>
                            </StyledView>

                            <StyledView className="flex-row justify-between items-end mb-3">
                                <StyledText className="text-gray-400 text-xs font-bold uppercase tracking-wider">Agent Usage</StyledText>
                                <StyledText className="text-white font-mono font-bold">{info?.AgentCount || 0} / {info?.AgentLimit}</StyledText>
                            </StyledView>

                            <StyledView className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mb-2">
                                <StyledView
                                    className={`h-full ${usagePercent > 90 ? 'bg-red-500' : 'bg-blue-500'}`}
                                    style={{ width: `${usagePercent}%` }}
                                />
                            </StyledView>

                            {usagePercent > 90 && (
                                <StyledView className="flex-row items-center mt-3 bg-red-900/20 p-2 rounded-lg border border-red-500/20">
                                    <AlertTriangle size={14} color="#ef4444" />
                                    <StyledText className="text-red-400 text-[10px] ml-2 font-bold uppercase">Threshold Reached. Upgrade required to add more agents.</StyledText>
                                </StyledView>
                            )}

                            <StyledView className="mt-6 pt-6 border-t border-slate-800 flex-row justify-between">
                                <StyledView>
                                    <StyledText className="text-gray-500 text-[9px] uppercase font-black tracking-widest mb-1">Next Payment</StyledText>
                                    <StyledView className="flex-row items-center">
                                        <Calendar size={12} color="#94a3b8" style={{ marginRight: 5 }} />
                                        <StyledText className="text-white font-bold text-sm">
                                            {info ? new Date(info.NextBillingDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                                        </StyledText>
                                    </StyledView>
                                </StyledView>
                                <StyledView className="items-end">
                                    <StyledText className="text-gray-500 text-[9px] uppercase font-black tracking-widest mb-1">Current Bill</StyledText>
                                    <StyledText className="text-green-400 font-mono font-bold text-lg">${info?.AmountDue || 0}</StyledText>
                                </StyledView>
                            </StyledView>
                        </StyledView>

                        {/* Plans */}
                        <StyledText className="text-white font-bold text-lg mb-4 flex-row items-center">
                            Available Plans
                        </StyledText>

                        <PlanOption
                            title="Starter"
                            price="$0/mo"
                            features={['Up to 5 Agents', 'Standard Security Audit', '7-Day Log Persistence']}
                            isCurrent={info?.Plan === 'Starter'}
                            onPress={() => handleUpgrade('Starter')}
                            disabled={upgrading}
                        />

                        <PlanOption
                            title="Pro"
                            price="$49.99/mo"
                            features={['Up to 50 Agents', 'Live Monitoring & Control', '60-Day Data History', 'DLP Protection']}
                            isCurrent={info?.Plan === 'Pro'}
                            isPopular
                            onPress={() => handleUpgrade('Pro')}
                            disabled={upgrading}
                        />

                        <PlanOption
                            title="Enterprise"
                            price="Contact Us"
                            features={['Unlimited Agents', 'Full Forensic Suite', 'Custom Audit Rules', '24/7 SIEM Integration']}
                            isCurrent={info?.Plan === 'Enterprise'}
                            onPress={() => Alert.alert('Contact Sales', 'Please visit monitorix.co.in to discuss Enterprise options.')}
                            disabled={upgrading}
                        />
                    </>
                )}

                <StyledView className="h-10" />
            </StyledScrollView>
        </StyledView>
    );
}

function PlanOption({ title, price, features, isCurrent, isPopular, onPress, disabled }: any) {
    return (
        <StyledView className={`bg-slate-900 rounded-2xl p-5 border mb-5 shadow-lg ${isCurrent ? 'border-blue-500 bg-blue-900/10' : 'border-slate-800'} ${isPopular && !isCurrent ? 'border-blue-500/20' : ''}`}>
            {isPopular && !isCurrent && (
                <StyledView className="absolute -top-3 right-5 bg-blue-600 px-3 py-1 rounded-full shadow-lg">
                    <StyledText className="text-white text-[9px] font-black uppercase">Most Popular</StyledText>
                </StyledView>
            )}

            <StyledView className="flex-row justify-between items-start mb-5">
                <StyledView>
                    <StyledText className="text-white font-black text-xl">{title}</StyledText>
                    <StyledText className="text-gray-400 font-mono text-sm mt-1">{price}</StyledText>
                </StyledView>
                {isCurrent && (
                    <StyledView className="bg-blue-500 px-3 py-1 rounded-full flex-row items-center shadow-md">
                        <ShieldCheck size={12} color="#fff" />
                        <StyledText className="text-white text-[10px] font-black ml-1 uppercase">Active</StyledText>
                    </StyledView>
                )}
            </StyledView>

            <StyledView className="mb-6 space-y-2">
                {features.map((f: string, i: number) => (
                    <StyledView key={i} className="flex-row items-center mb-2">
                        <StyledView className="w-4 h-4 rounded-full bg-slate-800 items-center justify-center mr-3">
                            <Check size={10} color="#3b82f6" />
                        </StyledView>
                        <StyledText className="text-gray-400 text-xs font-medium">{f}</StyledText>
                    </StyledView>
                ))}
            </StyledView>

            {!isCurrent && (
                <StyledTouchableOpacity
                    className="bg-blue-600 p-3.5 rounded-xl items-center justify-center flex-row shadow-xl active:bg-blue-700"
                    onPress={onPress}
                    disabled={disabled}
                >
                    <Zap size={16} color="white" />
                    <StyledText className="text-white font-black ml-2 uppercase tracking-wide">Select Plan</StyledText>
                </StyledTouchableOpacity>
            )}
        </StyledView>
    );
}
