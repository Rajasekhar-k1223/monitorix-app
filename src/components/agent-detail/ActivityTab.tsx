import React from 'react';
import { View, Text } from 'react-native';
import { styled } from 'nativewind';
import { Zap } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);

interface ActivityTabProps {
    activityLogs: any[];
    loading: boolean;
    formatDuration: (sec: number) => string;
}

const ActivityTab: React.FC<ActivityTabProps> = React.memo(({ activityLogs, loading, formatDuration }) => {
    return (
        <StyledView>
            <StyledText className="text-white font-bold text-lg mb-4">Activity Timeline</StyledText>
            {loading ? (
                <StyledText className="text-slate-500 text-center py-20">Loading timeline...</StyledText>
            ) : activityLogs.length > 0 ? (
                activityLogs.map((log, i) => (
                    <StyledView key={`${log.Timestamp || ''}-${log.ProcessName || ''}-${i}`} className="bg-slate-900 p-3 rounded-lg mb-2 border border-slate-800 flex-row items-center gap-3">
                        <StyledView className="w-1 h-8 rounded-full bg-purple-500" />
                        <StyledView className="flex-1">
                            <StyledView className="flex-row justify-between mb-1">
                                <StyledText className="text-purple-400 font-bold text-xs">{log.ProcessName || log.ActivityType}</StyledText>
                                <StyledView className="flex-row gap-2">
                                    <StyledText className="text-green-400 font-bold text-[9px]">
                                        {formatDuration(log.DurationSeconds || log.durationSeconds)}
                                    </StyledText>
                                    <StyledText className="text-slate-600 text-[9px]">{new Date(log.Timestamp).toLocaleTimeString()}</StyledText>
                                </StyledView>
                            </StyledView>
                            <StyledText className="text-slate-300 text-xs" numberOfLines={1}>{log.WindowTitle || log.Url || 'System Activity'}</StyledText>
                        </StyledView>
                    </StyledView>
                ))
            ) : (
                <StyledView className="py-20 items-center justify-center">
                    <Zap size={48} color="#1e293b" />
                    <StyledText className="text-slate-600 mt-4 text-center">No activity recorded today.</StyledText>
                </StyledView>
            )}
        </StyledView>
    );
});

export default ActivityTab;
