import React from 'react';
import { View, Text } from 'react-native';
import { styled } from 'nativewind';
import { Cpu, Server, HardDrive } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);

interface SpecsComponentProps {
    agent: any;
    hostname: string;
}

const SpecsComponent: React.FC<SpecsComponentProps> = React.memo(({ agent, hostname }) => {
    let hw: any = null;
    try {
        if (agent?.HardwareJson) { hw = JSON.parse(agent.HardwareJson); }
        else if (agent?.hardwareJson) { hw = JSON.parse(agent.hardwareJson); }
    } catch (e) {
        // failed to parse
    }

    if (!hw) {
        return (
            <StyledView className="py-20 items-center justify-center">
                <Cpu size={48} color="#334155" />
                <StyledText className="text-slate-600 mt-4 text-center italic">
                    Specs not available for this agent version.
                </StyledText>
            </StyledView>
        );
    }

    return (
        <StyledView className="gap-6">
            <StyledView className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                <StyledView className="flex-row items-center gap-3 mb-6 border-b border-slate-800 pb-4">
                    <Cpu size={24} color="#3b82f6" />
                    <StyledText className="text-white font-bold text-lg">Hardware Inventory</StyledText>
                </StyledView>

                <StyledView className="gap-4">
                    {/* CPU Section */}
                    <StyledView>
                        <StyledText className="text-slate-500 text-[10px] uppercase font-bold mb-1">Processor</StyledText>
                        <StyledText className="text-slate-200 font-medium text-sm">{hw.CpuModel || 'Unknown CPU'}</StyledText>
                        <StyledText className="text-slate-500 text-[10px] mt-1">{hw.CpuCores || '?'} Cores / {hw.CpuThreads || '?'} Threads</StyledText>
                    </StyledView>

                    <StyledView className="h-[1px] bg-slate-800" />

                    {/* Memory Section */}
                    <StyledView>
                        <StyledText className="text-slate-500 text-[10px] uppercase font-bold mb-1">Memory</StyledText>
                        <StyledText className="text-emerald-400 font-bold text-lg">{hw.RamTotalGB ? `${hw.RamTotalGB} GB` : 'Unknown'}</StyledText>
                        <StyledView className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                            <StyledView
                                className="bg-emerald-500 h-full"
                                style={{ width: `${Math.min(hw.RamPercent || 0, 100)}%` }}
                            />
                        </StyledView>
                        <StyledText className="text-slate-600 text-[10px] mt-1 text-right">{hw.RamPercent?.toFixed(1) || 0}% Used</StyledText>
                    </StyledView>

                    <StyledView className="h-[1px] bg-slate-800" />

                    {/* System Info */}
                    <StyledView>
                        <StyledText className="text-slate-500 text-[10px] uppercase font-bold mb-1">System Info</StyledText>
                        <StyledView className="flex-row flex-wrap gap-4 mt-2">
                            <StyledView className="bg-slate-950 p-2 rounded border border-slate-800 min-w-[100px]">
                                <StyledText className="text-slate-600 text-[10px]">Hostname</StyledText>
                                <StyledText className="text-slate-300 font-mono text-xs">{hostname}</StyledText>
                            </StyledView>
                            <StyledView className="bg-slate-950 p-2 rounded border border-slate-800 min-w-[100px]">
                                <StyledText className="text-slate-600 text-[10px]">Local IP</StyledText>
                                <StyledText className="text-slate-300 font-mono text-xs">{agent?.localIp || agent?.LocalIp || 'Unknown'}</StyledText>
                            </StyledView>
                            <StyledView className="bg-slate-950 p-2 rounded border border-slate-800 min-w-[100px]">
                                <StyledText className="text-slate-600 text-[10px]">Platform</StyledText>
                                <StyledText className="text-slate-300 font-mono text-xs capitalize">{hw.Platform || agent?.osType || agent?.OsType || 'Unknown'}</StyledText>
                            </StyledView>
                        </StyledView>
                    </StyledView>

                </StyledView>
            </StyledView>
        </StyledView>
    );
});

export default SpecsComponent;
