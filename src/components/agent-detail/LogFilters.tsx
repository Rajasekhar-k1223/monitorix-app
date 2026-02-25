import React from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { styled } from 'nativewind';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledTextInput = styled(TextInput);

interface LogFiltersProps {
    timeRange: '24h' | '7d' | '30d' | 'all' | 'custom';
    setTimeRange: (range: '24h' | '7d' | '30d' | 'all' | 'custom') => void;
    showCustomDate: boolean;
    setShowCustomDate: (show: boolean) => void;
    customStartDate: string;
    setCustomStartDate: (date: string) => void;
    onFetchEvents: () => void;
    getDateParams: () => any;
}

const LogFilters: React.FC<LogFiltersProps> = React.memo(({
    timeRange,
    setTimeRange,
    showCustomDate,
    setShowCustomDate,
    customStartDate,
    setCustomStartDate,
    onFetchEvents,
    getDateParams
}) => {
    return (
        <StyledView>
            <StyledView className="mb-4">
                <StyledView className="flex-row bg-slate-800 rounded-lg p-1 mb-2">
                    {['24h', '7d', '30d', 'all', 'custom'].map(r => (
                        <StyledTouchableOpacity
                            key={r}
                            onPress={() => {
                                setTimeRange(r as any);
                                if (r === 'custom') setShowCustomDate(true);
                                else setShowCustomDate(false);
                            }}
                            className={`flex-1 py-2 rounded ${timeRange === r ? 'bg-indigo-600' : 'transparent'}`}
                        >
                            <StyledText className={`text-center text-[10px] font-bold uppercase ${timeRange === r ? 'text-white' : 'text-gray-400'}`}>
                                {r}
                            </StyledText>
                        </StyledTouchableOpacity>
                    ))}
                </StyledView>

                {showCustomDate && (
                    <StyledView className="flex-row items-center gap-2 bg-slate-800 p-2 rounded-lg border border-slate-700">
                        <StyledText className="text-gray-400 text-xs">Date (YYYY-MM-DD):</StyledText>
                        <StyledTextInput
                            value={customStartDate}
                            onChangeText={setCustomStartDate}
                            className="flex-1 text-white bg-slate-900 p-2 rounded text-xs font-mono"
                            placeholder="2024-01-01"
                            placeholderTextColor="#64748b"
                        />
                        <StyledTouchableOpacity onPress={onFetchEvents} className="bg-indigo-600 p-2 rounded">
                            <StyledText className="text-white text-xs font-bold">Go</StyledText>
                        </StyledTouchableOpacity>
                    </StyledView>
                )}
            </StyledView>

            {/* Range info badge */}
            <StyledView className="mb-4 bg-slate-800 p-2 rounded">
                <StyledText className="text-gray-600 text-[10px] text-center">
                    Range: {timeRange} (Req: {getDateParams().start_date?.split('T')?.[1] || 'ALL'})
                </StyledText>
            </StyledView>
        </StyledView>
    );
});

export default LogFilters;
