import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';
import { styled } from 'nativewind';
import { Socket } from 'socket.io-client';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTextInput = styled(TextInput);
const StyledScrollView = styled(ScrollView);

interface TerminalTabProps {
    agentId: string;
    socket: Socket | null;
    hostname: string;
    command: string;
    setCommand: (text: string) => void;
    onSendCommand: () => void;
}

const TerminalTab: React.FC<TerminalTabProps> = React.memo(({
    agentId,
    socket,
    hostname,
    command,
    setCommand,
    onSendCommand
}) => {
    const [terminalOutput, setTerminalOutput] = useState([
        'Welcome to WatchSec Remote Shell',
        `Connected to ${hostname || 'agent'}...`
    ]);

    useEffect(() => {
        if (!socket) return;

        const handleOutput = (data: any) => {
            if (data.agentId === agentId && data.output) {
                setTerminalOutput(prev => [...prev, data.output.trimEnd()].slice(-100));
            }
        };

        socket.on('TerminalOutput', handleOutput);
        return () => {
            socket.off('TerminalOutput', handleOutput);
        };
    }, [socket, agentId]);
    return (
        <StyledView className="bg-black p-4 rounded-xl border border-slate-800 min-h-[400px]">
            <StyledScrollView className="mb-4">
                {terminalOutput.map((line, i) => (
                    <StyledText key={i} className="text-green-500 font-mono text-xs mb-1">{line}</StyledText>
                ))}
            </StyledScrollView>
            <StyledView className="flex-row items-center border-t border-slate-800 pt-2">
                <StyledText className="text-green-500 font-mono mr-2">{'>'}</StyledText>
                <StyledTextInput
                    value={command}
                    onChangeText={setCommand}
                    onSubmitEditing={onSendCommand}
                    className="flex-1 text-white font-mono h-10"
                    placeholder="Enter command..."
                    placeholderTextColor="#475569"
                />
            </StyledView>
        </StyledView>
    );
});

export default TerminalTab;
