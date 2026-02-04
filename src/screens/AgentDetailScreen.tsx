import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Dimensions, TextInput, Image, Alert, RefreshControl, FlatList } from 'react-native';
console.log("[WatchSec] JS Bundle Loaded Successfully");
import { api, API_URL } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import io, { Socket } from 'socket.io-client';
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, RTCView } from 'react-native-webrtc';
import EncryptedStorage from 'react-native-encrypted-storage';
import {
    Activity,
    Monitor,
    MousePointer,
    Image as ImageIcon,
    Mail,
    Cpu,
    Terminal,
    Folder,
    Shield,
    Lock,
    Unlock,
    Zap,
    FileText
} from 'lucide-react-native';
import SpecsComponent from '../components/SpecsComponent';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);
const StyledImage = styled(Image);

const { width } = Dimensions.get('window');

// Sparkline Component
const Sparkline = ({ data, width, height, color }: { data: number[], width: number, height: number, color: string }) => {
    if (!data || data.length === 0 || !width || !height || width <= 0 || height <= 0) return null;

    try {
        const max = 100;
        const min = 0;
        const range = max - min || 1;
        const processedData = data.map(v => isNaN(v) ? 0 : v);

        const points = processedData.map((val, i) => {
            const x = processedData.length > 1 ? (i / (processedData.length - 1)) * width : 0;
            const y = height - ((val - min) / range) * height;
            const safeY = isNaN(y) ? height : y;
            return `${x},${safeY}`;
        }).join(' ');

        if (!points) return null;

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
    } catch (e) {
        console.error("[Sparkline] Render error:", e);
        return null;
    }
};

// Tab Component
const TabButton = ({ title, active, onPress, Icon }: any) => (
    <StyledTouchableOpacity
        onPress={onPress}
        className={`px-6 py-3 items-center border-b-2 flex-row gap-2 ${active ? 'border-purple-500 bg-purple-500/10' : 'border-transparent'}`}
    >
        {Icon && <Icon size={16} color={active ? '#a855f7' : '#64748b'} />}
        <StyledText className={`font-bold text-xs uppercase tracking-wider ${active ? 'text-purple-400' : 'text-slate-500'}`}>{title}</StyledText>
    </StyledTouchableOpacity>
);

const formatDuration = (sec: number) => {
    if (!sec) return '';
    if (sec < 60) return `${sec.toFixed(1)}s`;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}m ${s}s`;
};

export default function AgentDetailScreen() {
    const route = useRoute<any>();
    const navigation = useNavigation();
    const { user, token } = useAuth();
    const { agentId, hostname, tab } = route.params || {};

    const [activeTab, setActiveTab] = useState<'logs' | 'activity' | 'monitor' | 'screenshots' | 'mail' | 'remote' | 'terminal' | 'files' | 'specs'>(tab || 'logs');
    const [agent, setAgent] = useState<any>(null);
    const [logs, setLogs] = useState<any[]>([]);
    const [devLogs, setDevLogs] = useState<string[]>([]);
    const [isDevLogsEnabled, setIsDevLogsEnabled] = useState(false);
    const [cpuHistory, setCpuHistory] = useState<number[]>(new Array(20).fill(0));
    const [memHistory, setMemHistory] = useState<number[]>(new Array(20).fill(0));

    // Files State
    const [currentPath, setCurrentPath] = useState<string>('/');
    const [files, setFiles] = useState<any[]>([]);
    const [fileContent, setFileContent] = useState<string | null>(null);
    const [isLoadingFiles, setIsLoadingFiles] = useState(false);

    // New Data States
    const [screenshots, setScreenshots] = useState<any[]>([]);
    const [activityLogs, setActivityLogs] = useState<any[]>([]);
    const [mailLogs, setMailLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [logsError, setLogsError] = useState<string | null>(null);

    // Filter State
    const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | 'all' | 'custom'>('24h');
    const [customStartDate, setCustomStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [showCustomDate, setShowCustomDate] = useState(false);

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
                    const memUsedMB = myAgent.memoryUsage ?? myAgent.MemoryUsage ?? 0;

                    let memPercent = 0;
                    try {
                        const hw = myAgent.hardwareJson ? JSON.parse(myAgent.hardwareJson) : null;
                        if (hw && hw.RamTotalGB) {
                            const totalMB = hw.RamTotalGB * 1024;
                            memPercent = (memUsedMB / totalMB) * 100;
                        } else {
                            // Fallback to 16GB if unknown
                            memPercent = (memUsedMB / 16000) * 100;
                        }
                    } catch (e) {
                        memPercent = (memUsedMB / 16000) * 100;
                    }

                    setCpuHistory(prev => [...prev.slice(1), cpu]);
                    setMemHistory(prev => [...prev.slice(1), memPercent]);

                    // SYNTHESIZE HEARTBEAT LOG (Verified against Web View)
                    const heartbeatLog = {
                        type: 'System Heartbeat',
                        details: `Status: ${myAgent.Status || 'Online'} | CPU: ${cpu.toFixed(1)}% | MEM: ${memUsedMB.toFixed(1)}MB`,
                        timestamp: new Date().toISOString()
                    };
                    setLogs(prev => mergeUniqueLogs([heartbeatLog], prev));
                }
            }
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchSecurityEvents();
    }, [agentId, timeRange, customStartDate]);

    /* Redundant useEffect removed - combined into the one at line 306 */


    // Helper to merge new logs with existing logs, removing duplicates
    const mergeUniqueLogs = (newLogs: any[], existingLogs: any[]) => {
        const unique = new Map();

        // Add existing logs
        existingLogs.forEach(log => {
            if (!log) return;
            // Key based on content, not index
            const key = `${log.timestamp}|${log.type}|${log.details}`;
            unique.set(key, log);
        });

        // Add/Overwrite with new logs
        newLogs.forEach(log => {
            if (!log) return;
            const key = `${log.timestamp}|${log.type}|${log.details}`;
            unique.set(key, log);
        });

        const merged = Array.from(unique.values())
            .sort((a, b) => {
                try {
                    const da = new Date(a.timestamp).getTime();
                    const db = new Date(b.timestamp).getTime();
                    if (isNaN(da) || isNaN(db)) return 0;
                    return db - da;
                } catch (e) { return 0; }
            })
            .slice(0, 2000);

        return merged;
    };

    // Helper to get date params based on selected range
    const getDateParams = () => {
        const params: any = {};

        const toUTCString = (date: Date) => {
            try {
                if (!date || isNaN(date.getTime())) return new Date().toISOString();
                return date.toISOString(); // Standard UTC
            } catch (e) {
                return new Date().toISOString();
            }
        };

        params.end_date = toUTCString(new Date());

        if (timeRange === '24h') {
            const start = new Date();
            start.setHours(start.getHours() - 24);
            params.start_date = toUTCString(start);
        } else if (timeRange === '7d') {
            const start = new Date();
            start.setDate(start.getDate() - 7);
            params.start_date = toUTCString(start);
        } else if (timeRange === '30d') {
            const start = new Date();
            start.setDate(start.getDate() - 30);
            params.start_date = toUTCString(start);
        } else if (timeRange === 'custom') {
            // customStartDate is YYYY-MM-DD
            const start = new Date(customStartDate);
            start.setHours(0, 0, 0, 0);
            params.start_date = toUTCString(start);

            const end = new Date(customStartDate);
            end.setHours(23, 59, 59, 999);
            params.end_date = toUTCString(end);
        }
        return params;
    };

    const fetchSecurityEvents = async () => {
        if (!agentId) return;
        setLogsError(null);
        try {
            console.log("[FetchEvents] Starting for:", agentId);
            const dateParams = getDateParams();
            const params: any = {
                ...dateParams,
                agent_id: agentId,
                date_range: timeRange
            };

            const res = await api.get(`/api/events/${agentId}`, { params });
            console.log("[FetchEvents] Response status:", res.status);

            if (res.data && Array.isArray(res.data)) {
                const normalized = res.data.map((l: any, idx: number) => ({
                    id: l.id || l._id || `${Date.now()}-${idx}`,
                    type: l.Type || l.type || 'Event',
                    details: l.Details || l.details || 'No details',
                    timestamp: l.Timestamp || l.timestamp || new Date().toISOString()
                }));

                console.log(`[FetchEvents] Success. Got ${normalized.length} events.`);

                setLogs(prev => {
                    const merged = mergeUniqueLogs(normalized, prev);
                    console.log(`[LogUpdate] Prev: ${prev.length}, Merged: ${merged.length}`);
                    return merged;
                });
            } else {
                console.log("[FetchEvents] No list data received:", res.data);
                setLogs([]);
            }
        } catch (e: any) {
            console.error("[FetchEvents] CRITICAL ERROR:", e);
            setLogsError(e.response?.data?.detail || e.message || "Network Error");
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchStatus(), fetchSecurityEvents(), fetchData()]);
        setRefreshing(false);
    };

    useEffect(() => {
        if (!agentId) return;
        console.log("[AgentDetail] Starting status polling for:", agentId);
        fetchStatus();
        const interval = setInterval(fetchStatus, 5000);
        return () => {
            console.log("[AgentDetail] Stopping status polling for:", agentId);
            clearInterval(interval);
        };
    }, [agentId]);

    const [frame, setFrame] = useState<string | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const pcRef = useRef<RTCPeerConnection | null>(null);
    const [remoteStream, setRemoteStream] = useState<any>(null);

    useEffect(() => {
        let active = true;
        const setupSocket = async () => {
            // Use token from context if available, fallback to storage (though context should be source of truth)
            if (!token || !active || !user) return;

            console.log(`[AgentDetail] Connecting Socket... Agent: ${agentId} Tenant: ${user.tenantId}`);

            const socket = io(API_URL, {
                path: '/socket.io',
                transports: ['websocket'],
                query: { token },
                auth: { token }
            });
            socketRef.current = socket;

            socket.on('connect', () => {
                console.log("[AgentDetail] Socket Connected");
                socket.emit('join', { room: 'dashboard' });
                if (agentId) socket.emit('join', { room: agentId });
                if (user.tenantId) {
                    console.log(`[AgentDetail] Joining room: tenant_${user.tenantId}`);
                    socket.emit('join', { room: `tenant_${user.tenantId}` });
                }
            });

            socket.on('new_alert', (evt: any) => {
                const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
                if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase()) {
                    if (evt.type === 'agent_log') {
                        setDevLogs(prev => [...prev, evt.details || evt.Details].slice(-100));
                    } else {
                        const normalized = {
                            type: evt.type || evt.Type || 'Alert',
                            details: evt.details || evt.Details || '',
                            timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString()
                        };
                        setLogs(prev => mergeUniqueLogs([normalized], prev));
                    }
                }
            });

            socket.on('ReceiveEvent', (evt: any) => {
                const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
                if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase()) {
                    if (evt.type === 'agent_log') {
                        setDevLogs(prev => [...prev, evt.details || evt.Details].slice(-100));
                    } else {
                        const normalized = {
                            type: evt.type || evt.Type || evt.title || evt.ActivityType || 'Event',
                            details: evt.details || evt.Details || `${evt.ProcessName || ''} ${evt.WindowTitle || ''}`.trim(),
                            timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString()
                        };
                        setLogs(prev => mergeUniqueLogs([normalized], prev));
                    }
                }
            });

            const handleGenericEvent = (evt: any) => {
                const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
                if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase()) {
                    const normalized = {
                        type: evt.type || evt.Type || evt.title || evt.ActivityType || 'Event',
                        details: evt.details || evt.Details || `${evt.ProcessName || ''} ${evt.WindowTitle || ''}`.trim(),
                        timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString()
                    };
                    setLogs(prev => mergeUniqueLogs([normalized], prev));
                }
            };

            socket.on('new_client_activity', handleGenericEvent);
            socket.on('new_event', handleGenericEvent);

            socket.on('stream_frame', (data: any) => {
                if (data.agentId === agentId && data.image) {
                    setFrame(data.image);
                }
            });

            // WebRTC Signaling (DISABLED: Backend uses MJPEG)
            /*
            socket.on('webrtc_offer', async (data: any) => {
                console.log("[AgentDetail] Received WebRTC Offer");
                if (pcRef.current) pcRef.current.close();

                const pc = new RTCPeerConnection({
                    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
                });
                pcRef.current = pc;

                pc.onaddstream = (event) => {
                    console.log("[AgentDetail] Received Remote Stream");
                    setRemoteStream(event.stream);
                };

                pc.onicecandidate = (event) => {
                    if (event.candidate) {
                        socket.emit('ice_candidate', {
                            target: agentId,
                            candidate: event.candidate
                        });
                    }
                };

                try {
                    await pc.setRemoteDescription(new RTCSessionDescription(data));
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    socket.emit('webrtc_answer', {
                        target: agentId,
                        sdp: answer.sdp,
                        type: answer.type
                    });
                } catch (err) {
                    console.error("[AgentDetail] WebRTC Error:", err);
                }
            });

            socket.on('ice_candidate', async (data: any) => {
                if (pcRef.current) {
                    try {
                        await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
                    } catch (e) {
                        console.error("[AgentDetail] Error adding ICE:", e);
                    }
                }
            });
            */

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
        return () => {
            active = false;
            socketRef.current?.disconnect();
            if (pcRef.current) {
                pcRef.current.close();
                pcRef.current = null;
            }
        };
    }, [agentId, token, user]);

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

    const handleToggleDevLogs = (enabled: boolean) => {
        if (!socketRef.current) return;
        setIsDevLogsEnabled(enabled);
        socketRef.current.emit('RemoteInput', {
            agentId,
            type: 'log_control',
            enabled
        });
        if (enabled) {
            setDevLogs(prev => [...prev, `[System] Requested log streaming...`]);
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



    const fetchData = async () => {
        if (!token || !agentId) return;
        setLoading(true);
        try {


            if (activeTab === 'screenshots') {
                // Backend does not support date params -> Fetch ALL and filter client-side
                const res = await api.get(`/api/screenshots/list/${agentId}`);
                let allScreenshots = res.data || [];

                // Client-side filtering
                const dateParams = getDateParams();
                if (dateParams.start_date) {
                    const start = new Date(dateParams.start_date);
                    allScreenshots = allScreenshots.filter((s: any) => new Date(s.Timestamp) >= start);
                }
                if (dateParams.end_date) {
                    const end = new Date(dateParams.end_date);
                    allScreenshots = allScreenshots.filter((s: any) => new Date(s.Timestamp) <= end);
                }

                setScreenshots(allScreenshots);
            } else if (activeTab === 'activity') {
                const prodParams: any = {};
                if (timeRange === '24h') prodParams.days = 1;
                else if (timeRange === '7d') prodParams.days = 7;
                else if (timeRange === '30d') prodParams.days = 30;
                else if (timeRange === 'custom') {
                    const dateParams = getDateParams();
                    prodParams.from_date = dateParams.start_date;
                    prodParams.to_date = dateParams.end_date;
                }

                const res = await api.get(`/api/events/activity/${agentId}`, { params: prodParams });
                setActivityLogs(res.data || []);
            } else if (activeTab === 'mail') {
                const params = getDateParams();
                const res = await api.get(`/api/mail/${agentId}`, { params });
                // Note: /api/mail is likely generic, but /api/mail/{agent_id} is specific if implemented.
                // The previous code used /api/mail + client side filter.
                // Step 396 showed: @router.get("/{agent_id}") for mail.
                // So /api/mail/{agentId} is CORRECT.

                setMailLogs(res.data || []);
            }
        } catch (e) {
            console.error("Fetch Error:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (['screenshots', 'activity', 'mail'].includes(activeTab)) {
            fetchData();
        }
    }, [activeTab]);

    const handleRemoteAction = (type: string, data: any = {}) => {
        if (!socketRef.current) return;
        socketRef.current.emit('RemoteInput', {
            agentId,
            type,
            ...data
        });
        Alert.alert("Success", `Command ${type} sent to agent.`);
    };

    if (!agentId) {
        return (
            <StyledView className="flex-1 bg-slate-950 items-center justify-center">
                <StyledText className="text-white">Agent ID missing in route params.</StyledText>
                <StyledTouchableOpacity onPress={() => navigation.goBack()} className="mt-4 bg-blue-600 px-4 py-2 rounded">
                    <StyledText className="text-white font-bold">Go Back</StyledText>
                </StyledTouchableOpacity>
            </StyledView>
        );
    }

    console.log(`[AgentDetail] Rendering. activeTab: ${activeTab}, Logs: ${logs.length}, Loading: ${loading}`);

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

            <StyledView className="bg-slate-900">
                <StyledScrollView horizontal showsHorizontalScrollIndicator={false} className="border-b border-slate-800">
                    <TabButton title="Logs" active={activeTab === 'logs'} onPress={() => setActiveTab('logs')} Icon={FileText} />
                    <TabButton title="Activity" active={activeTab === 'activity'} onPress={() => setActiveTab('activity')} Icon={Zap} />
                    <TabButton title="Monitor" active={activeTab === 'monitor'} onPress={() => setActiveTab('monitor')} Icon={Monitor} />
                    <TabButton title="Screenshots" active={activeTab === 'screenshots'} onPress={() => setActiveTab('screenshots')} Icon={ImageIcon} />
                    <TabButton title="Mail" active={activeTab === 'mail'} onPress={() => setActiveTab('mail')} Icon={Mail} />
                    <TabButton title="Remote" active={activeTab === 'remote'} onPress={() => setActiveTab('remote')} Icon={MousePointer} />
                    <TabButton title="Terminal" active={activeTab === 'terminal'} onPress={() => setActiveTab('terminal')} Icon={Terminal} />
                    <TabButton title="Files" active={activeTab === 'files'} onPress={() => setActiveTab('files')} Icon={Folder} />
                    <TabButton title="Specs" active={activeTab === 'specs'} onPress={() => setActiveTab('specs')} Icon={Cpu} />
                </StyledScrollView>
            </StyledView>

            {activeTab === 'logs' ? (
                <FlatList
                    style={{ flex: 1 }}
                    data={logs}
                    keyExtractor={(item, index) => index.toString()}
                    initialNumToRender={20}
                    maxToRenderPerBatch={20}
                    windowSize={10}
                    removeClippedSubviews={true}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                    contentContainerStyle={{ padding: 16 }}
                    renderItem={({ item: log }) => {

                        return (
                            <StyledView className="bg-slate-900 p-3 rounded-lg mb-2 border border-slate-800 border-l-4" style={{ borderLeftColor: (log.type || '').toLowerCase().includes('threat') ? '#ef4444' : '#3b82f6' }}>
                                <StyledView className="flex-row justify-between mb-1">
                                    <StyledText className="text-white font-bold text-xs">{log.type || 'Event'}</StyledText>
                                    <StyledText className="text-gray-500 text-[10px]">
                                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : new Date().toLocaleString()}
                                    </StyledText>
                                </StyledView>
                                <StyledText className="text-gray-400 text-xs">{log.details}</StyledText>
                            </StyledView>
                        );
                    }}
                    ListEmptyComponent={
                        <StyledText className="text-gray-600 italic text-center py-8">Waiting for events...</StyledText>
                    }
                    ListHeaderComponent={
                        <>
                            {/* Debug / Status Info */}
                            <StyledView className="mb-4 bg-slate-800 p-2 rounded">
                                <StyledText className="text-gray-400 text-xs text-center">
                                    Displaying {logs.length} events
                                </StyledText>
                                <StyledText className="text-gray-600 text-[10px] text-center">
                                    Range: {timeRange} (Req: {getDateParams().start_date?.split('T')?.[1] || 'ALL'})
                                </StyledText>
                            </StyledView>

                            {/* Heartbeat Visualization */}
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
                                        <StyledText className="text-purple-400 text-xs font-bold">CPU: {cpuHistory[cpuHistory.length - 1].toFixed(1)}%</StyledText>
                                    </StyledView>
                                    <StyledView className="flex-row items-center gap-2">
                                        <StyledView className="w-2 h-2 rounded-full bg-emerald-500" />
                                        <StyledText className="text-emerald-400 text-xs font-bold">MEM: {memHistory[memHistory.length - 1]?.toFixed(0)} MB</StyledText>
                                    </StyledView>
                                </StyledView>
                            </StyledView>

                            <StyledView className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6">
                                <StyledView className="flex-row justify-between items-center mb-4">
                                    <StyledText className="text-white font-bold text-lg">Development Logs</StyledText>
                                    <StyledTouchableOpacity
                                        onPress={() => handleToggleDevLogs(!isDevLogsEnabled)}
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

                            <StyledView>
                                {/* Date Filters */}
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
                                            <StyledTouchableOpacity onPress={fetchSecurityEvents} className="bg-indigo-600 p-2 rounded">
                                                <StyledText className="text-white text-xs font-bold">Go</StyledText>
                                            </StyledTouchableOpacity>
                                        </StyledView>
                                    )}
                                </StyledView>

                                <StyledText className="text-white font-bold mb-4 text-lg">Live Event Log</StyledText>
                                {logsError && (
                                    <StyledView className="bg-red-900/20 p-4 rounded-lg border border-red-500/50 mb-4">
                                        <StyledText className="text-red-400 text-center font-bold">Error Loading Logs</StyledText>
                                        <StyledText className="text-red-300 text-center text-xs mt-1">{logsError}</StyledText>
                                        <StyledTouchableOpacity onPress={fetchSecurityEvents} className="mt-2 bg-red-900/50 p-2 rounded self-center">
                                            <StyledText className="text-white text-xs">Retry</StyledText>
                                        </StyledTouchableOpacity>
                                    </StyledView>
                                )}
                            </StyledView>
                        </>
                    }
                />
            ) : (
                <StyledScrollView
                    contentContainerStyle={{ padding: 16 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                >
                    {activeTab === 'monitor' && (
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
                                        ) : (
                                            <StyledImage
                                                source={{ uri: `data:image/jpeg;base64,${frame}` }}
                                                className="w-full h-full"
                                                resizeMode="contain"
                                            />
                                        )}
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
                        </>
                    )}

                    {activeTab === 'remote' && (
                        <StyledView className="gap-6">
                            <StyledView className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                                <StyledText className="text-white font-bold text-xl mb-4">Remote Control</StyledText>
                                <StyledView className="flex-row flex-wrap gap-3">
                                    <StyledTouchableOpacity
                                        onPress={() => handleRemoteAction('lock')}
                                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                                    >
                                        <Lock size={24} color="#ef4444" />
                                        <StyledText className="text-white font-bold mt-2 text-xs">Lock Input</StyledText>
                                    </StyledTouchableOpacity>
                                    <StyledTouchableOpacity
                                        onPress={() => handleRemoteAction('block_input', { enabled: false })}
                                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                                    >
                                        <Unlock size={24} color="#10b981" />
                                        <StyledText className="text-white font-bold mt-2 text-xs">Unlock</StyledText>
                                    </StyledTouchableOpacity>
                                </StyledView>

                                <StyledView className="flex-row gap-3 mt-4">
                                    <StyledTouchableOpacity
                                        onPress={() => handleRemoteAction('start_recording')}
                                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                                    >
                                        <Zap size={24} color="#f59e0b" />
                                        <StyledText className="text-white font-bold mt-2 text-xs">Rec Session</StyledText>
                                    </StyledTouchableOpacity>
                                    <StyledTouchableOpacity
                                        onPress={() => {
                                            if (!socketRef.current) return;
                                            socketRef.current.emit('TakeScreenshot', { AgentId: agentId });
                                            Alert.alert("Success", "Screenshot command sent.");
                                        }}
                                        className="bg-slate-800 p-4 rounded-xl items-center justify-center flex-1 border border-slate-700"
                                    >
                                        <ImageIcon size={24} color="#3b82f6" />
                                        <StyledText className="text-white font-bold mt-2 text-xs">Capture Now</StyledText>
                                    </StyledTouchableOpacity>
                                </StyledView>
                                <StyledText className="text-slate-500 text-[10px] mt-6 text-center italic">Advanced keyboard/mouse controls are available in the Web Portal.</StyledText>
                            </StyledView>
                        </StyledView>
                    )}

                    {activeTab === 'screenshots' && (
                        <StyledView>
                            <StyledText className="text-white font-bold text-lg mb-4">Screenshots Gallery</StyledText>
                            {loading ? (
                                <StyledText className="text-slate-500 text-center py-20">Loading gallery...</StyledText>
                            ) : screenshots.length > 0 ? (
                                <StyledView className="flex-row flex-wrap gap-2">
                                    {screenshots.map((s, i) => (
                                        <StyledView key={i} className="w-[48%] bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
                                            <StyledImage
                                                source={{ uri: `${API_URL}${s.Url}&token=${token}` }}
                                                className="w-full h-32 bg-black"
                                                resizeMode="cover"
                                            />
                                            <StyledView className="p-2">
                                                <StyledText className="text-slate-400 text-[9px] font-mono" numberOfLines={1}>{new Date(s.Timestamp).toLocaleString()}</StyledText>
                                                {s.IsAlert && (
                                                    <StyledView className="mt-1 bg-red-900/30 self-start px-1 rounded border border-red-500/50">
                                                        <StyledText className="text-red-400 text-[8px] font-bold">ALERT</StyledText>
                                                    </StyledView>
                                                )}
                                            </StyledView>
                                        </StyledView>
                                    ))}
                                </StyledView>
                            ) : (
                                <StyledView className="py-20 items-center justify-center">
                                    <ImageIcon size={48} color="#1e293b" />
                                    <StyledText className="text-slate-600 mt-4 text-center">No screenshots captured yet.</StyledText>
                                </StyledView>
                            )}
                        </StyledView>
                    )}

                    {activeTab === 'activity' && (
                        <StyledView>
                            <StyledText className="text-white font-bold text-lg mb-4">Activity Timeline</StyledText>
                            {loading ? (
                                <StyledText className="text-slate-500 text-center py-20">Loading timeline...</StyledText>
                            ) : activityLogs.length > 0 ? (
                                activityLogs.map((log, i) => (
                                    <StyledView key={i} className="bg-slate-900 p-3 rounded-lg mb-2 border border-slate-800 flex-row items-center gap-3">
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
                    )}

                    {activeTab === 'mail' && (
                        <StyledView>
                            <StyledText className="text-white font-bold text-lg mb-4">Email Logs (DLP)</StyledText>
                            {loading ? (
                                <StyledText className="text-slate-500 text-center py-20">Monitoring mail traffic...</StyledText>
                            ) : mailLogs.length > 0 ? (
                                mailLogs.map((m, i) => (
                                    <StyledView key={i} className="bg-slate-900 p-4 rounded-xl mb-3 border border-slate-800">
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
                    )}

                    {activeTab === 'specs' && (
                        <SpecsComponent agent={agent} hostname={hostname} />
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
                                            <StyledView className="flex-1">
                                                <StyledText className={`${file.isDir ? 'text-blue-300 font-bold' : 'text-gray-300'}`}>{file.name}</StyledText>
                                                {!file.isDir && <StyledText className="text-gray-600 text-[10px]">{file.size} bytes</StyledText>}
                                            </StyledView>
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
            )}
        </StyledView>
    );
}
