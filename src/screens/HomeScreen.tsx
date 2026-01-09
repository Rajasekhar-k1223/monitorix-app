import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator, Dimensions } from 'react-native';
import { api } from '../api/client';
import EncryptedStorage from 'react-native-encrypted-storage';
import { styled } from 'nativewind';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledActivityIndicator = styled(ActivityIndicator);

const { width } = Dimensions.get('window');

// Simple Sparkline Component
const Sparkline = ({ data, width, height, color }: { data: number[], width: number, height: number, color: string }) => {
    if (!data || data.length === 0) return null;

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
            if (userInfo) setUser(JSON.parse(userInfo));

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

    const StatCard = ({ title, value, subtext, color }: any) => (
        <StyledView className={`bg-slate-800 p-4 rounded-xl mb-4 w-[48%] border border-slate-700 relative overflow-hidden`} style={{ borderColor: color }}>
            {/* Glow Effect */}
            <StyledView className="absolute top-0 right-0 w-16 h-16 rounded-bl-full -mr-4 -mt-4 opacity-20" style={{ backgroundColor: color }} />

            <StyledView className="flex-row justify-between items-start mb-2">
                <StyledText className="text-gray-400 text-xs font-bold uppercase">{title}</StyledText>
                {/* Visual Indicator */}
                <StyledView className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            </StyledView>

            <StyledText className="text-2xl font-bold text-white tracking-tight">{value}</StyledText>
            <StyledText className="text-gray-400 text-xs mt-1 font-medium">{subtext}</StyledText>
        </StyledView>
    );

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledScrollView
                contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
            >
                {/* Header */}
                <StyledView className="mt-6 mb-6">
                    <StyledView className="flex-row justify-between items-center mb-4">
                        <StyledView>
                            <StyledText className="text-2xl font-bold text-white">Command Center</StyledText>
                            <StyledText className="text-gray-400 text-xs">Global Security Operations</StyledText>
                        </StyledView>
                        <StyledTouchableOpacity onPress={() => navigation.navigate('Menu')} className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                            <StyledText className="text-blue-400 font-bold text-xs">MENU</StyledText>
                        </StyledTouchableOpacity>
                    </StyledView>

                    {/* Time Range Selector */}
                    <StyledView className="flex-row bg-slate-900 rounded-lg p-1 self-start border border-slate-800">
                        {[24, 168, 720].map(h => (
                            <StyledTouchableOpacity
                                key={h}
                                onPress={() => setTimeRange(h)}
                                className={`px-3 py-1 rounded-md ${timeRange === h ? 'bg-blue-600' : 'bg-transparent'}`}
                            >
                                <StyledText className={`text-xs font-bold ${timeRange === h ? 'text-white' : 'text-gray-500'}`}>
                                    {h === 24 ? '24H' : h === 168 ? '7D' : '30D'}
                                </StyledText>
                            </StyledTouchableOpacity>
                        ))}
                    </StyledView>
                </StyledView>

                {loading && !refreshing ? (
                    <StyledActivityIndicator size="large" color="#4f46e5" className="mt-20" />
                ) : stats ? (
                    <>
                        {/* Stats Grid */}
                        <StyledView className="flex-row flex-wrap justify-between">
                            <StatCard
                                title="Agents"
                                value={stats.agents.total}
                                subtext={`${stats.agents.online} Online`}
                                color="#3b82f6" // Blue
                            />
                            <StatCard
                                title="Threats"
                                value={stats.threats.total24h || stats.threats.total || 0}
                                subtext="Critical Alerts"
                                color="#ef4444" // Red
                            />
                            <StatCard
                                title="Network"
                                value={stats.network.inboundMbps}
                                subtext="Mbps Inbound"
                                color="#a855f7" // Purple
                            />
                            <StatCard
                                title="Score"
                                value={stats.productivity.globalScore}
                                subtext="Productivity Index"
                                color="#10b981" // Emerald
                            />
                        </StyledView>

                        {/* System Health Area Chart */}
                        <StyledView className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 shadow-sm">
                            <StyledText className="text-white font-bold mb-4 flex-row items-center">System Health Trends (24h)</StyledText>

                            <StyledView className="flex-row justify-between mb-2">
                                <StyledText className="text-xs text-purple-400">● CPU Usage</StyledText>
                                <StyledText className="text-xs text-emerald-400">● Memory Usage</StyledText>
                            </StyledView>

                            {stats.resources.trend && stats.resources.trend.length > 0 ? (
                                <View style={{ height: 120, overflow: 'hidden' }}>
                                    {/* CPU Chart */}
                                    <View style={{ position: 'absolute', top: 0, left: 0 }}>
                                        <Sparkline
                                            data={stats.resources.trend.map((t: any) => t.cpu)}
                                            width={width - 74} // Padding approx 
                                            height={120}
                                            color="#8b5cf6"
                                        />
                                    </View>
                                    {/* Memory Chart Overlay */}
                                    <View style={{ position: 'absolute', top: 0, left: 0, opacity: 0.7 }}>
                                        <Sparkline
                                            data={stats.resources.trend.map((t: any) => t.mem)}
                                            width={width - 74}
                                            height={120}
                                            color="#10b981"
                                        />
                                    </View>
                                </View>
                            ) : (
                                <StyledText className="text-gray-500 text-xs text-center py-10">No trend data available</StyledText>
                            )}
                        </StyledView>

                        {/* Recent Activity */}
                        <StyledView>
                            <StyledText className="text-lg font-bold text-white mb-4">Live Security Feed</StyledText>
                            {stats.recentLogs && stats.recentLogs.length > 0 ? (
                                stats.recentLogs.map((log: any, i: number) => (
                                    <StyledView key={i} className="bg-slate-900 p-3 rounded-lg mb-2 border border-slate-800 flex-row items-center">

                                        <StyledView className={`w-1 h-10 rounded-full mr-3 ${log.type.includes('Security') || log.type.includes('Threat') ? 'bg-red-500' : 'bg-blue-500'
                                            }`} />

                                        <View className="flex-1">
                                            <StyledView className="flex-row justify-between items-center mb-1">
                                                <StyledText className={`text-xs font-bold uppercase ${log.type.includes('Security') ? 'text-red-400' : 'text-blue-400'
                                                    }`}>
                                                    {log.type}
                                                </StyledText>
                                                <StyledText className="text-gray-500 text-[10px] font-mono">
                                                    {new Date(log.timestamp).toLocaleTimeString()}
                                                </StyledText>
                                            </StyledView>
                                            <StyledText className="text-gray-300 text-xs" numberOfLines={1}>{log.details}</StyledText>
                                            {log.agentId && (
                                                <StyledText className="text-gray-600 text-[10px] mt-1 font-mono">{log.agentId}</StyledText>
                                            )}
                                        </View>
                                    </StyledView>
                                ))
                            ) : (
                                <StyledText className="text-gray-500 italic text-center">No recent activity.</StyledText>
                            )}
                        </StyledView>
                    </>
                ) : (
                    <StyledText className="text-red-400 text-center mt-10">Failed to load payload.</StyledText>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
