import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator, Dimensions } from 'react-native';
import { api } from '../api/client';
import EncryptedStorage from 'react-native-encrypted-storage';
import { styled } from 'nativewind';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { LayoutDashboard, Zap, Shield, Activity, Bell, List } from 'lucide-react-native';
import Skeleton from '../components/Skeleton';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledActivityIndicator = styled(ActivityIndicator);

const { width } = Dimensions.get('window');

// Simple Sparkline Component
const Sparkline = ({ data, width, height, color }: { data: number[], width: number, height: number, color: string }) => {
    if (!data || data.length === 0) { return null; }

    // Normalize data
    const max = Math.max(...data, 100);
    const min = 0;
    const range = max - min;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    const fillPath = `M 0,${height} L ${points} L ${width},${height} Z`;
    const strokePath = `M ${points}`;

    return (
        <Svg width={width} height={height}>
            <Defs>
                <LinearGradient id={`grad${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={color} stopOpacity="0.3" />
                    <Stop offset="1" stopColor={color} stopOpacity="0" />
                </LinearGradient>
            </Defs>
            <Path d={fillPath} fill={`url(#grad${color.replace('#', '')})`} />
            <Path d={strokePath} stroke={color} strokeWidth="2" fill="none" />
        </Svg>
    );
};

export default function HomeScreen() {
    const navigation = useNavigation<any>();
    const [stats, setStats] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState(24);

    const loadData = async () => {
        try {
            const userInfo = await EncryptedStorage.getItem('user_info');
            if (userInfo) { setUser(JSON.parse(userInfo)); }

            const res = await api.get(`/api/dashboard/stats?hours=${timeRange}`);
            setStats(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [timeRange]);

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const logout = async () => {
        await EncryptedStorage.removeItem('auth_token');
        await EncryptedStorage.removeItem('user_info');
        navigation.replace('Login');
    };

    const StatCard = ({ title, value, subtext, color, loading }: any) => (
        <StyledView className={'bg-slate-900 p-5 rounded-2xl mb-4 w-[48%] border border-slate-800 relative overflow-hidden shadow-lg h-32 justify-between'} style={{ borderColor: loading ? '#1e293b' : color + '30' }}>
            <StyledView className="flex-row justify-between items-start">
                <StyledText className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{title}</StyledText>
                {!loading && <StyledView className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />}
            </StyledView>

            {loading ? (
                <StyledView>
                    <Skeleton width="100%" height={24} className="mb-2" />
                    <Skeleton width="60%" height={10} />
                </StyledView>
            ) : (
                <StyledView>
                    <StyledText className="text-3xl font-black text-white tracking-tighter">{value}</StyledText>
                    <StyledText className="text-gray-500 text-[10px] mt-1 font-bold uppercase tracking-tighter">{subtext}</StyledText>
                </StyledView>
            )}
        </StyledView>
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledScrollView
                contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Header */}
                <StyledView className="mt-6 mb-8 flex-row justify-between items-center">
                    <StyledView>
                        <StyledView className="flex-row items-center mb-1">
                            <Zap size={16} color="#3b82f6" fill="#3b82f6" style={{ marginRight: 8 }} />
                            <StyledText className="text-3xl font-black text-white uppercase tracking-tighter">Command</StyledText>
                        </StyledView>
                        <StyledText className="text-gray-500 text-[10px] font-black uppercase tracking-[3px]">Global Security Matrix</StyledText>
                    </StyledView>
                    <StyledTouchableOpacity
                        onPress={() => navigation.navigate('Menu')}
                        className="bg-slate-900 p-3 rounded-2xl border border-slate-800 shadow-xl active:bg-slate-800"
                    >
                        <LayoutDashboard size={20} color="#3b82f6" />
                    </StyledTouchableOpacity>
                </StyledView>

                {/* Time Range Selector */}
                <StyledView className="flex-row bg-slate-900 rounded-2xl p-1.5 self-start border border-slate-800 mb-8 shadow-sm">
                    {[24, 168, 720].map(h => (
                        <StyledTouchableOpacity
                            key={h}
                            onPress={() => setTimeRange(h)}
                            className={`px-6 py-2 rounded-xl ${timeRange === h ? 'bg-blue-600 shadow-lg shadow-blue-500/30' : 'bg-transparent'}`}
                        >
                            <StyledText className={`text-[10px] font-black uppercase tracking-widest ${timeRange === h ? 'text-white' : 'text-gray-500'}`}>
                                {h === 24 ? '24H' : h === 168 ? '7D' : '30D'}
                            </StyledText>
                        </StyledTouchableOpacity>
                    ))}
                </StyledView>

                {/* Stats Grid */}
                <StyledView className="flex-row flex-wrap justify-between">
                    <StatCard
                        title="Active Fleet"
                        value={stats?.agents?.total}
                        subtext={`${stats?.agents?.online} Online`}
                        color="#3b82f6"
                        loading={loading && !refreshing}
                    />
                    <StatCard
                        title="Critical Threats"
                        value={stats?.threats?.total24h || stats?.threats?.total || 0}
                        subtext="Anomalies Found"
                        color="#ef4444"
                        loading={loading && !refreshing}
                    />
                    <StatCard
                        title="Data Ingress"
                        value={stats?.network?.inboundMbps}
                        subtext="Mbps Inbound"
                        color="#a855f7"
                        loading={loading && !refreshing}
                    />
                    <StatCard
                        title="Pulse Index"
                        value={stats?.productivity?.globalScore}
                        subtext="Efficiency"
                        color="#10b981"
                        loading={loading && !refreshing}
                    />
                </StyledView>

                {/* System Health Area Chart */}
                <StyledView className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 shadow-2xl relative overflow-hidden">
                    <StyledView className="flex-row items-center mb-6">
                        <Activity size={18} color="#3b82f6" style={{ marginRight: 10 }} />
                        <StyledText className="text-white font-black uppercase text-sm tracking-widest">System Health Trends</StyledText>
                    </StyledView>

                    <StyledView className="flex-row justify-between mb-4">
                        <StyledView className="flex-row items-center">
                            <StyledView className="w-1.5 h-1.5 rounded-full bg-purple-500 mr-2" />
                            <StyledText className="text-[9px] font-black uppercase text-gray-500 tracking-tighter">CPU Load</StyledText>
                        </StyledView>
                        <StyledView className="flex-row items-center">
                            <StyledView className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2" />
                            <StyledText className="text-[9px] font-black uppercase text-gray-500 tracking-tighter">Memory Allocation</StyledText>
                        </StyledView>
                    </StyledView>

                    {loading && !refreshing ? (
                        <StyledView className="h-32 bg-slate-800/20 rounded-xl justify-center items-center">
                            <Skeleton width="100%" height={120} borderRadius={12} />
                        </StyledView>
                    ) : stats?.resources?.trend?.length > 0 ? (
                        <View style={{ height: 120, overflow: 'hidden' }}>
                            <View style={{ position: 'absolute', top: 0, left: 0 }}>
                                <Sparkline
                                    data={stats.resources.trend.map((t: any) => t.cpu)}
                                    width={width - 84}
                                    height={120}
                                    color="#8b5cf6"
                                />
                            </View>
                            <View style={{ position: 'absolute', top: 0, left: 0, opacity: 0.7 }}>
                                <Sparkline
                                    data={stats.resources.trend.map((t: any) => t.mem)}
                                    width={width - 84}
                                    height={120}
                                    color="#10b981"
                                />
                            </View>
                        </View>
                    ) : (
                        <StyledView className="h-32 justify-center items-center">
                            <StyledText className="text-gray-600 text-[10px] font-black uppercase tracking-[3px]">Awaiting Telemetry...</StyledText>
                        </StyledView>
                    )}
                </StyledView>

                {/* Live Feed */}
                <StyledView>
                    <StyledView className="flex-row justify-between items-center mb-6">
                        <StyledView className="flex-row items-center">
                            <Bell size={18} color="#f59e0b" style={{ marginRight: 10 }} />
                            <StyledText className="text-white font-black uppercase text-sm tracking-widest">Security Feed</StyledText>
                        </StyledView>
                        <StyledTouchableOpacity>
                            <StyledText className="text-blue-500 text-[10px] font-black uppercase">Refresh</StyledText>
                        </StyledTouchableOpacity>
                    </StyledView>

                    {loading && !refreshing ? (
                        [1, 2, 3].map(i => (
                            <StyledView key={i} className="bg-slate-900 p-4 rounded-xl mb-3 border border-slate-800 h-16 justify-center">
                                <Skeleton width="100%" height={12} className="mb-2" />
                                <Skeleton width="40%" height={8} />
                            </StyledView>
                        ))
                    ) : stats?.recentLogs?.length > 0 ? (
                        stats.recentLogs.map((log: any, i: number) => (
                            <StyledView key={i} className="bg-slate-900 p-4 rounded-2xl mb-3 border border-slate-800 flex-row items-center shadow-md">
                                <StyledView className={`w-1 h-12 rounded-full mr-4 ${log.type.includes('Security') || log.type.includes('Threat') ? 'bg-red-500 shadow-lg shadow-red-500/50' : 'bg-blue-500 shadow-lg shadow-blue-500/50'}`} />
                                <StyledView className="flex-1">
                                    <StyledView className="flex-row justify-between items-center mb-1">
                                        <StyledText className={`text-[9px] font-black uppercase tracking-widest ${log.type.includes('Security') ? 'text-red-400' : 'text-blue-400'}`}>
                                            {log.type}
                                        </StyledText>
                                        <StyledText className="text-gray-500 text-[8px] font-black mono uppercase">
                                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </StyledText>
                                    </StyledView>
                                    <StyledText className="text-gray-200 text-xs font-medium" numberOfLines={1}>{log.details}</StyledText>
                                    {log.agentId && (
                                        <StyledText className="text-gray-600 text-[8px] mt-1 font-mono uppercase tracking-tighter">{log.agentId}</StyledText>
                                    )}
                                </StyledView>
                            </StyledView>
                        ))
                    ) : (
                        <StyledView className="py-10 items-center justify-center opacity-40">
                            <StyledText className="text-gray-500 font-bold uppercase tracking-widest text-xs">No Recent Alerts</StyledText>
                        </StyledView>
                    )}
                </StyledView>
            </StyledScrollView>
        </StyledView>
    );
}
