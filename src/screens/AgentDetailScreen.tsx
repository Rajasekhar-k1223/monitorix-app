import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Dimensions, TextInput, Image, Alert } from 'react-native';
import { api, API_URL } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import io, { Socket } from 'socket.io-client';
import EncryptedStorage from 'react-native-encrypted-storage';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);
const StyledImage = styled(Image);

const { width } = Dimensions.get('window');

// Sparkline Component
const Sparkline = ({ data, width, height, color }: { data: number[], width: number, height: number, color: string }) => {
    if (!data || data.length === 0) return null;
    const max = 100;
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
                <LinearGradient id={`gradDetail${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={color} stopOpacity="0.3" />
                    <Stop offset="1" stopColor={color} stopOpacity="0" />
                </LinearGradient>
            </Defs>
            <Path d={fillPath} fill={`url(#gradDetail${color.replace('#', '')})`} />
            <Path d={strokePath} stroke={color} strokeWidth="2" fill="none" />
        </Svg>
    );
};

// Tab Component
const TabButton = ({ title, active, onPress }: any) => (
    <StyledTouchableOpacity
        onPress={onPress}
        className={`flex-1 p-3 items-center border-b-2 ${active ? 'border-purple-500' : 'border-transparent'}`}
    >
        <StyledText className={`font-bold ${active ? 'text-purple-400' : 'text-gray-500'}`}>{title}</StyledText>
    </StyledTouchableOpacity>
);

export default function AgentDetailScreen() {
    const route = useRoute<any>();
    const navigation = useNavigation();
    const { agentId, hostname } = route.params || {};

    const [activeTab, setActiveTab] = useState<'monitor' | 'terminal' | 'files'>('monitor');
    const [agent, setAgent] = useState<any>(null);
    const [logs, setLogs] = useState<any[]>([]);
    const [cpuHistory, setCpuHistory] = useState<number[]>(new Array(20).fill(0));
    const [memHistory, setMemHistory] = useState<number[]>(new Array(20).fill(0));

    // Files State
    const [currentPath, setCurrentPath] = useState<string>('/');
    const [files, setFiles] = useState<any[]>([]);
    const [fileContent, setFileContent] = useState<string | null>(null);
    const [isLoadingFiles, setIsLoadingFiles] = useState(false);

    const socketRef = useRef<Socket | null>(null);

    // Terminal State
    const [terminalOutput, setTerminalOutput] = useState(['Welcome to WatchSec Remote Shell', `Connected to ${hostname || 'agent'}...`]);
    const [command, setCommand] = useState('');

    // Fetch Status Logic (Same as before)
    const fetchStatus = async () => {
        try {
            const res = await api.get('/api/status');
            if (res.data) {
                const myAgent = res.data.find((a: any) => (a.agentId || a.AgentId) === agentId);
                if (myAgent) {
                    setAgent(myAgent);
                    const cpu = myAgent.cpuUsage ?? myAgent.CpuUsage ?? 0;
                    const mem = myAgent.memoryUsage ?? myAgent.MemoryUsage ?? 0;
                    setCpuHistory(prev => [...prev.slice(1), cpu]);
                    setMemHistory(prev => [...prev.slice(1), (mem / 16000) * 100]);
                }
            }
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 3000);
        return () => clearInterval(interval);
    }, [agentId]);

    const [frame, setFrame] = useState<string | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);

    useEffect(() => {
        let active = true;
        const setupSocket = async () => {
            const token = await EncryptedStorage.getItem('auth_token');
            if (!token || !active) return;
            const socket = io(API_URL, { transports: ['websocket'], query: { token } });
            socketRef.current = socket;

            socket.on('connect', () => {
                socket.emit('join', { room: 'dashboard' });
                if (agentId) socket.emit('join', { room: agentId });
            });

            socket.on('new_alert', (evt: any) => {
                const evtAgentId = evt.agentId || evt.agent_id;
                if (evtAgentId === agentId) setLogs(prev => [evt, ...prev].slice(0, 50));
            });

            socket.on('receive_stream_frame', (data: any) => {
                if (data.agentId === agentId && data.image) {
                    setFrame(data.image);
                }
            });

            // Terminal
            socket.on('TerminalOutput', (data: any) => {
                if (data.agentId === agentId && data.output) {
                    setTerminalOutput(prev => [...prev, data.output.trimEnd()].slice(-100));
                }
            });

            // Files
            socket.on('FileResponse', (data: any) => {
                if (data.agentId === agentId) {
                    setIsLoadingFiles(false);
                    if (data.error) {
                        console.error("File Error:", data.error);
                        Alert.alert("Error", data.error);
                        return;
                    }
                    if (data.action === 'list') {
                        setFiles(data.items || []);
                        setCurrentPath(data.path);
                        setFileContent(null);
                    } else if (data.action === 'read') {
                        setFileContent(data.content);
                    }
                }
            });
        };
        setupSocket();
        return () => { active = false; socketRef.current?.disconnect(); };
    }, [agentId]);

    const handleToggleStream = () => {
        if (!socketRef.current) return;
        if (isStreaming) {
            socketRef.current.emit('stop_stream', { agentId });
            setIsStreaming(false);
            setFrame(null);
        } else {
            socketRef.current.emit('start_stream', { agentId });
            setIsStreaming(true);
        }
    };

    const handleSendCommand = () => {
        if (!command.trim() || !socketRef.current) return;
        setTerminalOutput(prev => [...prev, `> ${command}`]);
        socketRef.current.emit('TerminalInput', { agentId, command: command });
        setCommand('');
    };

    const fetchFiles = (path: string = '/') => {
        if (!socketRef.current) return;
        setIsLoadingFiles(true);
        socketRef.current.emit('FileRequest', { agentId, action: 'list', path });
    };

    const handleFileClick = (file: any) => {
        if (!socketRef.current) return;
        if (file.isDir) {
            fetchFiles(file.path);
        } else {
            setIsLoadingFiles(true);
            socketRef.current.emit('FileRequest', { agentId, action: 'read', path: file.path });
        }
    };

    useEffect(() => {
        if (activeTab === 'files' && files.length === 0) {
            fetchFiles();
        }
    }, [activeTab]);

    return (
        <StyledView className="flex-1 bg-slate-950">
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <View>
                    <StyledText className="text-xl font-bold text-white text-center">{hostname || 'Agent Detail'}</StyledText>
                    <StyledText className="text-gray-500 text-xs text-center">{agentId}</StyledText>
                </View>
                <StyledView className="w-10" />
            </StyledView>

            <StyledView className="flex-row border-b border-slate-800 bg-slate-900">
                <TabButton title="Monitor" active={activeTab === 'monitor'} onPress={() => setActiveTab('monitor')} />
                <TabButton title="Terminal" active={activeTab === 'terminal'} onPress={() => setActiveTab('terminal')} />
                <TabButton title="Files" active={activeTab === 'files'} onPress={() => setActiveTab('files')} />
            </StyledView>

            <StyledScrollView contentContainerStyle={{ padding: 16 }}>
                {activeTab === 'monitor' && (
                    <>
                        <StyledView className="bg-black rounded-xl h-48 mb-6 border border-slate-700 items-center justify-center relative overflow-hidden">
                            {frame ? (
                                <StyledView className="w-full h-full">
                                    <StyledImage
                                        source={{ uri: `data:image/jpeg;base64,${frame}` }}
                                        className="w-full h-full"
                                        resizeMode="contain"
                                    />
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
                                    onPress={handleToggleStream}
                                    className={`px-3 py-1 rounded ${isStreaming ? 'bg-red-600' : 'bg-green-600'}`}
                                >
                                    <StyledText className="text-white text-xs font-bold">
                                        {isStreaming ? 'STOP' : 'CONNECT'}
                                    </StyledText>
                                </StyledTouchableOpacity>
                            </StyledView>
                        </StyledView>

                        <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6">
                            <StyledText className="text-white font-bold mb-4">Live Resources</StyledText>
                            <View style={{ height: 100, overflow: 'hidden' }}>
                                <View style={{ position: 'absolute', top: 0, left: 0 }}>
                                    <Sparkline data={cpuHistory} width={width - 66} height={100} color="#8b5cf6" />
                                </View>
                                <View style={{ position: 'absolute', top: 0, left: 0, opacity: 0.6 }}>
                                    <Sparkline data={memHistory} width={width - 66} height={100} color="#10b981" />
                                </View>
                            </View>
                            <StyledView className="flex-row justify-between mt-2">
                                <StyledText className="text-purple-400 text-xs font-bold">CPU: {cpuHistory[cpuHistory.length - 1].toFixed(1)}%</StyledText>
                                <StyledText className="text-emerald-400 text-xs font-bold">MEM: {memHistory[memHistory.length - 1]?.toFixed(0)} MB</StyledText>
                            </StyledView>
                        </StyledView>

                        <StyledView>
                            <StyledText className="text-white font-bold mb-4 text-lg">Live Event Log</StyledText>
                            {logs.length > 0 ? logs.map((log, i) => (
                                <StyledView key={i} className="bg-slate-900 p-3 rounded-lg mb-2 border border-slate-800 border-l-4" style={{ borderLeftColor: log.severity === 'critical' ? '#ef4444' : '#3b82f6' }}>
                                    <StyledView className="flex-row justify-between mb-1">
                                        <StyledText className="text-white font-bold text-xs">{log.type || log.title || 'Event'}</StyledText>
                                        <StyledText className="text-gray-500 text-[10px]">{new Date().toLocaleTimeString()}</StyledText>
                                    </StyledView>
                                    <StyledText className="text-gray-400 text-xs">{log.details}</StyledText>
                                </StyledView>
                            )) : (
                                <StyledText className="text-gray-600 italic text-center py-8">Waiting for events...</StyledText>
                            )}
                        </StyledView>
                    </>
                )}

                {activeTab === 'terminal' && (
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
                                onSubmitEditing={handleSendCommand}
                                className="flex-1 text-white font-mono h-10"
                                placeholder="Enter command..."
                                placeholderTextColor="#475569"
                            />
                        </StyledView>
                    </StyledView>
                )}

                {activeTab === 'files' && (
                    <StyledView className="bg-slate-900 rounded-xl border border-slate-800 p-4 min-h-[400px]">
                        <StyledView className="flex-row items-center justify-between mb-4 pb-2 border-b border-gray-800">
                            <StyledText className="text-gray-400 text-xs font-mono flex-1 mr-2" numberOfLines={1}>{currentPath}</StyledText>
                            <StyledTouchableOpacity onPress={() => fetchFiles(currentPath)} disabled={isLoadingFiles}>
                                <StyledText className="text-blue-400 font-bold text-xs">{isLoadingFiles ? 'Loading...' : 'Refresh'}</StyledText>
                            </StyledTouchableOpacity>
                        </StyledView>

                        {fileContent !== null ? (
                            <StyledView>
                                <StyledView className="flex-row justify-between mb-2">
                                    <StyledText className="text-white font-bold text-xs">File Content</StyledText>
                                    <StyledTouchableOpacity onPress={() => setFileContent(null)}>
                                        <StyledText className="text-blue-400 text-xs">Close</StyledText>
                                    </StyledTouchableOpacity>
                                </StyledView>
                                <StyledScrollView className="bg-black p-2 rounded h-80">
                                    <StyledText className="text-green-400 font-mono text-xs">{fileContent}</StyledText>
                                </StyledScrollView>
                            </StyledView>
                        ) : (
                            <StyledView>
                                {currentPath !== '/' && (
                                    <StyledTouchableOpacity
                                        className="p-3 border-b border-gray-800 flex-row items-center"
                                        onPress={() => fetchFiles(currentPath + '/..')}
                                    >
                                        <StyledText className="text-yellow-500 font-bold mr-2">📂</StyledText>
                                        <StyledText className="text-gray-300">..</StyledText>
                                    </StyledTouchableOpacity>
                                )}
                                {files.map((file, i) => (
                                    <StyledTouchableOpacity
                                        key={i}
                                        className="p-3 border-b border-gray-800 flex-row items-center"
                                        onPress={() => handleFileClick(file)}
                                    >
                                        <StyledText className="text-xl mr-3">{file.isDir ? '📂' : '📄'}</StyledText>
                                        <View className="flex-1">
                                            <StyledText className={`${file.isDir ? 'text-blue-300 font-bold' : 'text-gray-300'}`}>{file.name}</StyledText>
                                            {!file.isDir && <StyledText className="text-gray-600 text-[10px]">{file.size} bytes</StyledText>}
                                        </View>
                                    </StyledTouchableOpacity>
                                ))}
                                {files.length === 0 && !isLoadingFiles && (
                                    <StyledText className="text-gray-500 text-center py-8">Empty Directory</StyledText>
                                )}
                            </StyledView>
                        )}
                    </StyledView>
                )}
            </StyledScrollView>
        </StyledView>
    );
}
