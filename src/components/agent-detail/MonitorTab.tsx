import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Dimensions } from 'react-native';
import { styled } from 'nativewind';
import { RTCView } from 'react-native-webrtc';
import SystemHealth from './SystemHealth';
import { Socket } from 'socket.io-client';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledImage = styled(Image);

const { width } = Dimensions.get('window');

interface MonitorTabProps {
    agentId: string;
    socket: Socket | null;
    remoteStream: any;
    isStreaming: boolean;
    onToggleStream: () => void;
    cpuHistory: number[];
    memHistory: number[];
}

const MonitorTab: React.FC<MonitorTabProps> = React.memo(({
    agentId,
    socket,
    remoteStream,
    isStreaming,
    onToggleStream,
    cpuHistory,
    memHistory
}) => {
    const [frame, setFrame] = useState<string | null>(null);

    useEffect(() => {
        if (!socket || !isStreaming) {
            setFrame(null);
            return;
        }

        const handleFrame = (data: any) => {
            if (data && data.agentId === agentId && typeof data.image === 'string' && data.image.length > 0) {
                setFrame(data.image);
            }
        };

        socket.on('stream_frame', handleFrame);
        return () => {
            socket.off('stream_frame', handleFrame);
        };
    }, [socket, agentId, isStreaming]);
    return (
        <>
            <StyledView className="bg-black rounded-xl h-48 mb-6 border border-slate-700 items-center justify-center relative overflow-hidden">
                {(remoteStream || frame) ? (
                    <StyledView className="w-full h-full">
                        {remoteStream && RTCView ? (
                            <RTCView
                                streamURL={remoteStream.toURL()}
                                style={{ width: '100%', height: '100%' }}
                                objectFit="contain"
                            />
                        ) : frame ? (
                            <StyledImage
                                source={{ uri: `data:image/jpeg;base64,${frame}` }}
                                className="w-full h-full"
                                resizeMode="contain"
                            />
                        ) : null}
                        <StyledView className="absolute top-2 right-2 px-2 py-1 bg-red-600 rounded">
                            <StyledText className="text-white text-xs font-bold animate-pulse">LIVE</StyledText>
                        </StyledView>
                    </StyledView>
                ) : (
                    <StyledView className="items-center">
                        <StyledText className="text-gray-500 font-mono mb-2">[NO VIDEO SIGNAL]</StyledText>
                        <StyledText className="text-gray-600 text-xs">Waiting for stream...</StyledText>
                    </StyledView>
                )}

                <StyledView className="absolute bottom-2 right-2">
                    <StyledTouchableOpacity
                        onPress={onToggleStream}
                        className={`px-3 py-1 rounded ${isStreaming ? 'bg-red-600' : 'bg-green-600'}`}
                    >
                        <StyledText className="text-white text-xs font-bold">
                            {isStreaming ? 'STOP' : 'CONNECT'}
                        </StyledText>
                    </StyledTouchableOpacity>
                </StyledView>
            </StyledView>

            <SystemHealth cpuHistory={cpuHistory} memHistory={memHistory} />
        </>
    );
});

export default MonitorTab;
