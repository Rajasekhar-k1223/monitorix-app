import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { styled } from 'nativewind';
import { Socket } from 'socket.io-client';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

interface DevLogsProps {
    agentId: string;
    socket: Socket | null;
    isDevLogsEnabled: boolean;
    onToggleDevLogs: (enabled: boolean) => void;
}

const DevLogs: React.FC<DevLogsProps> = React.memo(({ agentId, socket, isDevLogsEnabled, onToggleDevLogs }) => {
    const [devLogs, setDevLogs] = useState<string[]>([]);

    useEffect(() => {
        if (!socket || !isDevLogsEnabled) return;

        const handleEvent = (evt: any) => {
            const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
            if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase() && evt.type === 'agent_log') {
                setDevLogs(prev => [...prev, evt.details || evt.Details].slice(-100));
            }
        };

        socket.on('new_alert', handleEvent);
        socket.on('ReceiveEvent', handleEvent);

        return () => {
            socket.off('new_alert', handleEvent);
            socket.off('ReceiveEvent', handleEvent);
        };
    }, [socket, agentId, isDevLogsEnabled]);
    return (
        <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6">
            <StyledView className="flex-row justify-between items-center mb-4">
                <StyledText className="text-white font-bold text-lg">Development Logs</StyledText>
                <StyledTouchableOpacity
                    onPress={() => onToggleDevLogs(!isDevLogsEnabled)}
                    className={`px-3 py-1 rounded-full ${isDevLogsEnabled ? 'bg-purple-600' : 'bg-slate-700'}`}
                >
                    <StyledText className="text-white text-[10px] font-bold">
                        {isDevLogsEnabled ? 'ENABLED' : 'DISABLED'}
                    </StyledText>
                </StyledTouchableOpacity>
            </StyledView>

            {isDevLogsEnabled ? (
                <StyledView className="bg-black p-3 rounded-lg border border-slate-800 h-60">
                    <StyledScrollView nestedScrollEnabled={true}>
                        {devLogs.length > 0 ? devLogs.map((log, i) => (
                            <StyledText key={i} className="text-green-500 font-mono text-[10px] mb-1">
                                {log}
                            </StyledText>
                        )) : (
                            <StyledText className="text-gray-600 italic text-[10px]">Waiting for logs...</StyledText>
                        )}
                    </StyledScrollView>
                </StyledView>
            ) : (
                <StyledView className="py-4 items-center">
                    <StyledText className="text-gray-600 text-xs text-center">Enable Development Logs to see live debug output from the agent.</StyledText>
                </StyledView>
            )}
        </StyledView>
    );
});

export default DevLogs;
