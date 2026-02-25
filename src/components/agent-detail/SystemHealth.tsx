import React from 'react';
import { View, Text, Dimensions } from 'react-native';
import { styled } from 'nativewind';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';

const StyledView = styled(View);
const StyledText = styled(Text);

const { width } = Dimensions.get('window');

// Sparkline Component
const Sparkline = ({ data, width: sparkWidth, height, color }: { data: number[], width: number, height: number, color: string }) => {
    if (!data || data.length === 0 || !sparkWidth || !height || sparkWidth <= 0 || height <= 0) return null;

    try {
        const max = 100;
        const min = 0;
        const range = max - min || 1;
        const processedData = data
            .map(v => (typeof v === 'number' && isFinite(v)) ? v : 0);

        if (processedData.length === 0) return null;

        const points = processedData.map((val, i) => {
            const x = processedData.length > 1 ? (i / (processedData.length - 1)) * sparkWidth : 0;
            const y = height - ((val - min) / range) * height;

            // Critical Safety: Ensure coordinates are finite numbers
            const safeX = isFinite(x) ? x : 0;
            const safeY = isFinite(y) ? y : height;

            return `${safeX},${safeY}`;
        }).join(' ');

        if (!points) return null;

        const fillPath = `M 0,${height} L ${points} L ${sparkWidth},${height} Z`;
        const strokePath = `M ${points}`;

        return (
            <Svg width={sparkWidth} height={height}>
                <Defs>
                    <LinearGradient id={`gradDetail${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={color} stopOpacity="0.3" />
                        <Stop offset="1" stopColor={color} stopOpacity="0" />
                    </LinearGradient>
                </Defs>
                <Path d={fillPath} fill={`url(#gradDetail${color.replace('#', '')})`} />
                <Path d={strokePath} stroke={color} strokeWidth="2" fill="none" />
            </Svg>
        );
    } catch (e) {
        console.error("[Sparkline] Render error:", e);
        return null;
    }
};

interface SystemHealthProps {
    cpuHistory: number[];
    memHistory: number[];
}

const SystemHealth: React.FC<SystemHealthProps> = React.memo(({ cpuHistory, memHistory }) => {
    return (
        <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6">
            <StyledText className="text-white font-bold mb-4">System Health (Live)</StyledText>
            <View style={{ height: 80, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', top: 0, left: 0 }}>
                    <Sparkline data={cpuHistory} width={width - 66} height={80} color="#8b5cf6" />
                </View>
                <View style={{ position: 'absolute', top: 0, left: 0, opacity: 0.6 }}>
                    <Sparkline data={memHistory} width={width - 66} height={80} color="#10b981" />
                </View>
            </View>
            <StyledView className="flex-row justify-between mt-2">
                <StyledView className="flex-row items-center gap-2">
                    <StyledView className="w-2 h-2 rounded-full bg-purple-500" />
                    <StyledText className="text-purple-400 text-xs font-bold">CPU: {cpuHistory[cpuHistory.length - 1]?.toFixed(1)}%</StyledText>
                </StyledView>
                <StyledView className="flex-row items-center gap-2">
                    <StyledView className="w-2 h-2 rounded-full bg-emerald-500" />
                    <StyledText className="text-emerald-400 text-xs font-bold">MEM: {memHistory[memHistory.length - 1]?.toFixed(0)} MB</StyledText>
                </StyledView>
            </StyledView>
        </StyledView>
    );
});

export default SystemHealth;
