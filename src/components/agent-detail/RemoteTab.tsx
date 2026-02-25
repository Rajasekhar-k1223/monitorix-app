import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { styled } from 'nativewind';
import { Lock, Unlock, Zap, Image as ImageIcon } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);

interface RemoteTabProps {
    agentId: string;
    onRemoteAction: (type: string, data?: any) => void;
    onTakeScreenshot: () => void;
}

const RemoteTab: React.FC<RemoteTabProps> = ({ agentId, onRemoteAction, onTakeScreenshot }) => {
    return (
        <StyledView className="gap-6">
            <StyledView className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                <StyledText className="text-white font-bold text-xl mb-4">Remote Control</StyledText>
                <StyledView className="flex-row flex-wrap gap-3">
                    <StyledTouchableOpacity
                        onPress={() => onRemoteAction('lock')}
                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                    >
                        <Lock size={24} color="#ef4444" />
                        <StyledText className="text-white font-bold mt-2 text-xs">Lock Input</StyledText>
                    </StyledTouchableOpacity>
                    <StyledTouchableOpacity
                        onPress={() => onRemoteAction('block_input', { enabled: false })}
                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                    >
                        <Unlock size={24} color="#10b981" />
                        <StyledText className="text-white font-bold mt-2 text-xs">Unlock</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>

                <StyledView className="flex-row gap-3 mt-4">
                    <StyledTouchableOpacity
                        onPress={() => onRemoteAction('start_recording')}
                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                    >
                        <Zap size={24} color="#f59e0b" />
                        <StyledText className="text-white font-bold mt-2 text-xs">Rec Session</StyledText>
                    </StyledTouchableOpacity>
                    <StyledTouchableOpacity
                        onPress={onTakeScreenshot}
                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                    >
                        <ImageIcon size={24} color="#3b82f6" />
                        <StyledText className="text-white font-bold mt-2 text-xs">Capture Now</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>
                <StyledText className="text-slate-500 text-[10px] mt-6 text-center italic">Advanced keyboard/mouse controls are available in the Web Portal.</StyledText>
            </StyledView>
        </StyledView>
    );
};

export default RemoteTab;
