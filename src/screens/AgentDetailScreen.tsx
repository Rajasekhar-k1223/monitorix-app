import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Dimensions, TextInput, Image, Alert, RefreshControl, FlatList } from 'react-native';
console.log('[WatchSec] JS Bundle Loaded Successfully');
import { api, API_URL } from '../api/client';
import { styled } from 'nativewind';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import io, { Socket } from 'socket.io-client';
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription } from 'react-native-webrtc';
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
    FileText,
} from 'lucide-react-native';
import SpecsComponent from '../components/SpecsComponent';

// New Sub-components
import SystemHealth from '../components/agent-detail/SystemHealth';
import DevLogs from '../components/agent-detail/DevLogs';
import LogFilters from '../components/agent-detail/LogFilters';
import MonitorTab from '../components/agent-detail/MonitorTab';
import RemoteTab from '../components/agent-detail/RemoteTab';
import ScreenshotsTab from '../components/agent-detail/ScreenshotsTab';
import ActivityTab from '../components/agent-detail/ActivityTab';
import MailTab from '../components/agent-detail/MailTab';
import TerminalTab from '../components/agent-detail/TerminalTab';
import FilesTab from '../components/agent-detail/FilesTab';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);
const StyledTextInput = styled(TextInput);
const StyledImage = styled(Image);

const { width } = Dimensions.get('window');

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
    if (!sec) { return ''; }
    if (sec < 60) { return `${sec.toFixed(1)}s`; }
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}m ${s}s`;
};

export default function AgentDetailScreen() {
    const route = useRoute<any>();
    const navigation = useNavigation();
    const isFocused = useIsFocused();
    const { user, token } = useAuth();
    const { agentId, hostname, tab } = route.params || {};

    const [activeTab, setActiveTab] = useState<'logs' | 'activity' | 'monitor' | 'screenshots' | 'mail' | 'remote' | 'terminal' | 'files' | 'specs'>(tab || 'logs');
    const [agent, setAgent] = useState<any>(null);
    const [logs, setLogs] = useState<any[]>([]);
    const [socket, setSocket] = useState<Socket | null>(null);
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
    const [logsLoading, setLogsLoading] = useState(false);

    const socketRef = useRef<Socket | null>(null);

    // Terminal State
    const [command, setCommand] = useState('');
    const tabRef = useRef(activeTab);

    useEffect(() => {
        tabRef.current = activeTab;
    }, [activeTab]);

    // Fetch Status Logic (Same as before)
    const fetchStatus = async () => {
        if (!agentId) { return; }
        try {
            const res = await api.get('/api/status');
            if (res.data && Array.isArray(res.data)) {
                // Case-insensitive lookup
                const myAgent = res.data.find((a: any) =>
                    (a.agentId || a.AgentId || '').toString().toLowerCase() === agentId.toString().toLowerCase()
                );

                if (myAgent) {
                    setAgent(myAgent);

                    // Extract stats from nested or top-level fields
                    const stats = myAgent.SystemStats || myAgent.systemStats || myAgent;
                    const cpu = parseFloat(stats.cpuUsage || stats.CPUUsage || stats.cpu || '0');
                    const memUsedMB = parseFloat(stats.memoryUsed || stats.MemoryUsed || stats.ram || stats.UsedMemory || '0');

                    let memPercent = 0;
                    try {
                        const hw = myAgent.hardwareJson ? JSON.parse(myAgent.hardwareJson) : (myAgent.HardwareJson ? JSON.parse(myAgent.HardwareJson) : null);
                        if (hw && (hw.RamTotalGB || hw.TotalMemoryGB)) {
                            const totalMB = (hw.RamTotalGB || hw.TotalMemoryGB) * 1024;
                            memPercent = (memUsedMB / totalMB) * 100;
                        } else {
                            // Fallback to 16GB if unknown
                            memPercent = (memUsedMB / 16000) * 100;
                        }
                    } catch (e) {
                        memPercent = (memUsedMB / 16000) * 100;
                    }

                    setCpuHistory(prev => [...prev.slice(1), isFinite(cpu) ? cpu : 0]);
                    setMemHistory(prev => [...prev.slice(1), isFinite(memPercent) ? memPercent : 0]);
                }
            }
        } catch (e) { console.error('[fetchStatus] Error:', e); }
    };

    useEffect(() => {
        fetchSecurityEvents();
    }, [agentId, timeRange, customStartDate]);

    /* Redundant useEffect removed - combined into the one at line 306 */


    // Helper to merge new logs with existing logs, removing duplicates
    const mergeUniqueLogs = (newLogs: any[], existingLogs: any[]) => {
        if (!Array.isArray(newLogs) || !Array.isArray(existingLogs)) { return existingLogs || []; }
        const unique = new Map();

        // Add existing logs
        existingLogs.forEach(log => {
            if (!log) { return; }
            // Key based on content, not index
            const key = `${log.timestamp}|${log.type}|${log.details}`;
            unique.set(key, log);
        });

        // Add/Overwrite with new logs
        newLogs.forEach(log => {
            if (!log) { return; }
            const key = `${log.timestamp}|${log.type}|${log.details}`;
            unique.set(key, log);
        });

        const merged = Array.from(unique.values())
            .sort((a, b) => {
                try {
                    const da = new Date(a.timestamp).getTime();
                    const db = new Date(b.timestamp).getTime();
                    if (isNaN(da) || isNaN(db)) { return 0; }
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
                if (!date || isNaN(date.getTime())) { return new Date().toISOString(); }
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

    const fetchSecurityEvents = useCallback(async () => {
        if (!agentId || !token) { return; }
        const targetTab = 'logs';
        setLogsLoading(true);
        setLogsError(null);
        try {
            const params = getDateParams();
            const res = await api.get(`/api/events/${agentId}`, { params });
            if (res.data && Array.isArray(res.data)) {
                if (tabRef.current !== targetTab) return; // Guard against tab change
                const normalized = res.data.map((l: any, idx: number) => ({
                    id: l.id || `evt-${idx}-${Math.random()}`,
                    type: l.Type || l.type || 'Event',
                    details: l.Message || l.details || l.Details || '',
                    timestamp: l.Timestamp || l.timestamp || new Date().toISOString(),
                }));
                setLogs(prev => mergeUniqueLogs(normalized, prev));
            } else {
                if (tabRef.current === targetTab) setLogs([]);
            }
        } catch (e: any) {
            console.error('[FetchEvents] Error:', e);
            if (tabRef.current === targetTab) {
                setLogsError(e.response?.data?.detail || e.message || 'Network Error');
            }
        } finally {
            if (tabRef.current === targetTab) setLogsLoading(false);
        }
    }, [agentId, token, getDateParams]);

    const fetchData = useCallback(async () => {
        if (!token || !agentId) { return; }
        const targetTab = activeTab;
        if (targetTab === 'logs') {
            return fetchSecurityEvents();
        }
        setLoading(true);
        try {
            if (targetTab === 'screenshots') {
                const res = await api.get(`/api/screenshots/list/${agentId}`);
                let allScreenshots = res.data || [];
                const dp = getDateParams();
                if (dp.start_date) {
                    const start = new Date(dp.start_date);
                    allScreenshots = allScreenshots.filter((s: any) => new Date(s.Timestamp) >= start);
                }
                if (dp.end_date) {
                    const end = new Date(dp.end_date);
                    allScreenshots = allScreenshots.filter((s: any) => new Date(s.Timestamp) <= end);
                }
                if (tabRef.current === targetTab) setScreenshots(allScreenshots);
            } else if (targetTab === 'activity') {
                const prodParams: any = {};
                if (timeRange === '24h') prodParams.days = 1;
                else if (timeRange === '7d') prodParams.days = 7;
                else if (timeRange === '30d') prodParams.days = 30;
                else if (timeRange === 'custom') {
                    const dp = getDateParams();
                    prodParams.from_date = dp.start_date;
                    prodParams.to_date = dp.end_date;
                }
                const res = await api.get(`/api/events/activity/${agentId}`, { params: prodParams });
                if (tabRef.current === targetTab) setActivityLogs(res.data || []);
            } else if (targetTab === 'mail') {
                const params = getDateParams();
                const res = await api.get(`/api/mail/${agentId}`, { params });
                if (tabRef.current === targetTab) setMailLogs(res.data || []);
            }
        } catch (e) {
            console.error('Fetch Error:', e);
        } finally {
            if (tabRef.current === targetTab) setLoading(false);
        }
    }, [agentId, token, activeTab, timeRange, getDateParams, fetchSecurityEvents]);

    const handleRemoteAction = useCallback((type: string, data: any = {}) => {
        if (!socketRef.current) { return; }
        socketRef.current.emit('RemoteInput', {
            agentId,
            type,
            ...data,
        });
        Alert.alert('Success', `Action ${type} sent.`);
    }, [agentId]);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchStatus(), fetchData()]);
        setRefreshing(false);
    };

    useEffect(() => {
        if (!agentId || !isFocused) { return; }
        fetchStatus();
        const interval = setInterval(fetchStatus, 10000); // 10s interval
        return () => {
            clearInterval(interval);
        };
    }, [agentId, isFocused]);

    const [isStreaming, setIsStreaming] = useState(false);
    const pcRef = useRef<RTCPeerConnection | null>(null);
    const [remoteStream, setRemoteStream] = useState<any>(null);

    useEffect(() => {
        let active = true;
        let s: Socket | null = null;

        const setupSocket = async () => {
            if (!token || !active || !user) { return; }

            s = io(API_URL, {
                path: '/socket.io',
                transports: ['websocket'],
                query: { token },
                auth: { token },
            });
            socketRef.current = s;
            setSocket(s);

            if (s) {
                s.on('connect', () => {
                    if (s) {
                        s.emit('join', { room: 'dashboard' });
                        if (agentId) { s.emit('join', { room: agentId }); }
                        if (user.tenantId) {
                            s.emit('join', { room: `tenant_${user.tenantId}` });
                        }
                    }
                });

                s.on('new_alert', (evt: any) => {
                    const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
                    if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase()) {
                        if (evt.type !== 'agent_log') {
                            const normalized = {
                                type: evt.type || evt.Type || 'Alert',
                                details: evt.details || evt.Details || '',
                                timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString(),
                            };
                            setLogs(prev => mergeUniqueLogs([normalized], prev));
                        }
                    }
                });

                s.on('ReceiveEvent', (evt: any) => {
                    const evtAgentId = evt.agentId || evt.agent_id || evt.AgentId;
                    if (evtAgentId?.toString().toLowerCase() === agentId?.toString().toLowerCase()) {
                        if (evt.type !== 'agent_log') {
                            const normalized = {
                                type: evt.type || evt.Type || evt.title || evt.ActivityType || 'Event',
                                details: evt.details || evt.Details || `${evt.ProcessName || ''} ${evt.WindowTitle || ''}`.trim(),
                                timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString(),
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
                            timestamp: evt.timestamp || evt.Timestamp || new Date().toISOString(),
                        };
                        setLogs(prev => mergeUniqueLogs([normalized], prev));
                    }
                };

                s.on('new_client_activity', handleGenericEvent);
                s.on('new_event', handleGenericEvent);

                // WebRTC Signaling (DISABLED: Backend uses MJPEG)
                /*
                s.on('webrtc_offer', async (data: any) => {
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
                            s.emit('ice_candidate', {
                                target: agentId,
                                candidate: event.candidate
                            });
                        }
                    };
                
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data));
                        const answer = await pc.createAnswer();
                        await pc.setLocalDescription(answer);
                        s.emit('webrtc_answer', {
                            target: agentId,
                            sdp: answer.sdp,
                            type: answer.type
                        });
                    } catch (err) {
                        console.error("[AgentDetail] WebRTC Error:", err);
                    }
                });
                
                s.on('ice_candidate', async (data: any) => {
                    if (pcRef.current) {
                        try {
                            await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
                        } catch (e) {
                            console.error("[AgentDetail] Error adding ICE:", e);
                        }
                    }
                });
                */

                // Terminal: Listeners moved to sub-components

                // Files
                s.on('FileResponse', (data: any) => {
                    if (data.agentId === agentId) {
                        setIsLoadingFiles(false);
                        if (data.error) {
                            console.error('File Error:', data.error);
                            Alert.alert('Error', data.error);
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
            }
        };
        setupSocket();
        return () => {
            active = false;
            if (s) {
                s.removeAllListeners();
                s.disconnect();
            }
            setSocket(null);
            socketRef.current = null;
            if (pcRef.current) {
                pcRef.current.close();
                pcRef.current = null;
            }
        };
    }, [agentId, token, user]);

    const handleToggleStream = useCallback(() => {
        if (!socketRef.current) { return; }
        if (isStreaming) {
            socketRef.current.emit('stop_stream', { agentId });
            setIsStreaming(false);
        } else {
            socketRef.current.emit('start_stream', { agentId });
            setIsStreaming(true);
        }
    }, [isStreaming, agentId]);

    const handleToggleDevLogs = useCallback((enabled: boolean) => {
        if (!socketRef.current) { return; }
        setIsDevLogsEnabled(enabled);
        socketRef.current.emit('RemoteInput', {
            agentId,
            type: 'log_control',
            enabled,
        });
    }, [agentId]);

    const handleSendCommand = useCallback(() => {
        if (!command.trim() || !socketRef.current) { return; }
        socketRef.current.emit('TerminalInput', { agentId, command: command });
        setCommand('');
    }, [command, agentId]);

    const fetchFiles = useCallback((path: string = '/') => {
        if (!socketRef.current) { return; }
        setIsLoadingFiles(true);
        socketRef.current.emit('FileRequest', { agentId, action: 'list', path });
    }, [agentId]);

    const handleFileClick = useCallback((file: any) => {
        if (!socketRef.current) { return; }
        if (file.isDir) {
            fetchFiles(file.path);
        } else {
            setIsLoadingFiles(true);
            socketRef.current.emit('FileRequest', { agentId, action: 'read', path: file.path });
        }
    }, [agentId, fetchFiles]);

    useEffect(() => {
        if (['screenshots', 'activity', 'mail', 'logs'].includes(activeTab)) {
            fetchData();
        } else if (activeTab === 'files' && files.length === 0) {
            fetchFiles();
        }
    }, [activeTab, fetchData, fetchFiles, files.length]);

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
                    data={logs || []}
                    keyExtractor={(item, index) => item?.id || `log-${index}-${Math.random()}`}
                    initialNumToRender={20}
                    maxToRenderPerBatch={20}
                    windowSize={5}
                    removeClippedSubviews={true}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                    contentContainerStyle={{ padding: 16 }}
                    renderItem={({ item: log }) => {
                        if (!log) { return null; }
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
                            <SystemHealth cpuHistory={cpuHistory} memHistory={memHistory} />

                            <DevLogs
                                agentId={agentId}
                                socket={socket}
                                isDevLogsEnabled={isDevLogsEnabled}
                                onToggleDevLogs={handleToggleDevLogs}
                            />

                            <LogFilters
                                timeRange={timeRange}
                                setTimeRange={setTimeRange}
                                showCustomDate={showCustomDate}
                                setShowCustomDate={setShowCustomDate}
                                customStartDate={customStartDate}
                                setCustomStartDate={setCustomStartDate}
                                onFetchEvents={fetchSecurityEvents}
                                getDateParams={getDateParams}
                            />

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
                        </>
                    }
                />
            ) : (
                <StyledScrollView
                    contentContainerStyle={{ padding: 16 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                >
                    {activeTab === 'monitor' && (
                        <MonitorTab
                            agentId={agentId}
                            socket={socket}
                            remoteStream={remoteStream}
                            isStreaming={isStreaming}
                            onToggleStream={handleToggleStream}
                            cpuHistory={cpuHistory}
                            memHistory={memHistory}
                        />
                    )}

                    {activeTab === 'remote' && (
                        <RemoteTab
                            agentId={agentId}
                            onRemoteAction={handleRemoteAction}
                            onTakeScreenshot={() => {
                                if (!socketRef.current) { return; }
                                socketRef.current.emit('TakeScreenshot', { AgentId: agentId });
                                Alert.alert('Success', 'Screenshot command sent.');
                            }}
                        />
                    )}

                    {activeTab === 'screenshots' && (
                        <ScreenshotsTab
                            screenshots={screenshots}
                            loading={loading}
                            API_URL={API_URL}
                            token={token}
                        />
                    )}

                    {activeTab === 'activity' && (
                        <ActivityTab
                            activityLogs={activityLogs}
                            loading={loading}
                            formatDuration={formatDuration}
                        />
                    )}

                    {activeTab === 'mail' && (
                        <MailTab
                            mailLogs={mailLogs}
                            loading={loading}
                        />
                    )}

                    {activeTab === 'specs' && (
                        <SpecsComponent agent={agent} hostname={hostname} />
                    )}

                    {activeTab === 'terminal' && (
                        <TerminalTab
                            agentId={agentId}
                            socket={socket}
                            hostname={hostname}
                            command={command}
                            setCommand={setCommand}
                            onSendCommand={handleSendCommand}
                        />
                    )}

                    {activeTab === 'files' && (
                        <FilesTab
                            currentPath={currentPath}
                            files={files}
                            fileContent={fileContent}
                            isLoadingFiles={isLoadingFiles}
                            onFetchFiles={fetchFiles}
                            onFileClick={handleFileClick}
                            setFileContent={setFileContent}
                        />
                    )}
                </StyledScrollView>
            )}
        </StyledView>
    );
}
