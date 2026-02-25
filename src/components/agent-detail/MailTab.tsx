import React from 'react';
import { View, Text } from 'react-native';
import { styled } from 'nativewind';
import { Mail } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);

interface MailTabProps {
    mailLogs: any[];
    loading: boolean;
}

const MailTab: React.FC<MailTabProps> = React.memo(({ mailLogs, loading }) => {
    return (
        <StyledView>
            <StyledText className="text-white font-bold text-lg mb-4">Email Logs (DLP)</StyledText>
            {loading ? (
                <StyledText className="text-slate-500 text-center py-20">Monitoring mail traffic...</StyledText>
            ) : mailLogs.length > 0 ? (
                mailLogs.map((m, i) => (
                    <StyledView key={`${m.Timestamp || ''}-${m.Subject || ''}-${i}`} className="bg-slate-900 p-4 rounded-xl mb-3 border border-slate-800">
                        <StyledView className="flex-row justify-between mb-2">
                            <StyledText className="text-blue-400 font-bold text-xs" numberOfLines={1}>{m.Subject || '(No Subject)'}</StyledText>
                            <StyledView className={`px-2 py-0.5 rounded ${m.RiskLevel === 'High' ? 'bg-red-900/30' : 'bg-green-900/30'}`}>
                                <StyledText className={`text-[9px] font-bold ${m.RiskLevel === 'High' ? 'text-red-400' : 'text-green-400'}`}>{m.RiskLevel}</StyledText>
                            </StyledView>
                        </StyledView>
                        <StyledText className="text-slate-400 text-[10px] mb-1">From: {m.Sender}</StyledText>
                        <StyledText className="text-slate-400 text-[10px] mb-2">To: {m.Recipient}</StyledText>
                        <StyledText className="text-slate-500 text-[9px] italic" numberOfLines={2}>{m.BodyPreview}</StyledText>
                    </StyledView>
                ))
            ) : (
                <StyledView className="py-20 items-center justify-center">
                    <Mail size={48} color="#1e293b" />
                    <StyledText className="text-slate-600 mt-4 text-center">No intercepted mail found.</StyledText>
                </StyledView>
            )}
        </StyledView>
    );
});

export default MailTab;
