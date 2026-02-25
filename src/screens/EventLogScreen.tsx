import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import io, { Socket } from 'socket.io-client';
import { api, API_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Activity, Monitor } from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function EventLogScreen() {
    const navigation = useNavigation<any>();
    const { user, token } = useAuth();
    const [events, setEvents] = useState<any[]>([]);
    const [status, setStatus] = useState('Connecting...');
    const [refreshing, setRefreshing] = useState(false);
    const bgSocketRef = useRef<Socket | null>(null);

    const fetchEvents = async () => {
        try {
            const res = await api.get('/api/events/dashboard?limit=50');
            if (res.data) {setEvents(res.data);}
        } catch (e) { console.error(e); }
        finally { setRefreshing(false); }
    };

    useEffect(() => {
        fetchEvents();

        let active = true;
        if (!token || !user) {return;}

        const socket = io(API_URL, {
            path: '/socket.io',
            transports: ['websocket'],
            auth: { token },
            query: { token },
        });
        bgSocketRef.current = socket;

        socket.on('connect', () => {
            console.log('EventLog Socket Connected');
            setStatus('Live');
            if (user?.tenantId) {
                socket.emit('join', { room: `tenant_${user.tenantId}` });
            }
        });

        socket.on('disconnect', () => {
            setStatus('Disconnected');
        });

        // Listen for new events
        const handleEvent = (evt: any) => {
            console.log('New Event Received:', evt);
            setEvents(prev => [evt, ...prev].slice(0, 100)); // Keep last 100
        };

        socket.on('ReceiveEvent', handleEvent);
        socket.on('new_client_activity', handleEvent);
        socket.on('new_event', handleEvent);

        return () => {
            active = false;
            socket.off('ReceiveEvent');
            socket.off('new_client_activity');
            socket.off('new_event');
            socket.disconnect();
        };
    }, [token, user]);

    const getSeverityColor = (type: string, details: string) => {
        const t = (type || '').toLowerCase();
        const d = (details || '').toLowerCase();

        if (t.includes('block') || t.includes('threat') || d.includes('kill')) {return 'text-red-500';}
        if (t.includes('warning') || d.includes('risk')) {return 'text-yellow-500';}
        if (t.includes('web')) {return 'text-blue-400';}
        return 'text-green-400';
    };

    const getIcon = (type: string) => {
        const t = (type || '').toLowerCase();
        if (t.includes('process')) {return <Activity size={16} color="#9ca3af" />;}
        if (t.includes('web')) {return <Monitor size={16} color="#60a5fa" />;}
        return <ShieldAlert size={16} color={t.includes('block') ? '#ef4444' : '#10b981'} />;
    };

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header */}
            <StyledView className="p-4 pt-12 border-b border-gray-800 flex-row items-center justify-between bg-slate-900">
                <StyledTouchableOpacity onPress={() => navigation.goBack()}>
                    <StyledText className="text-blue-400 font-bold">← Back</StyledText>
                </StyledTouchableOpacity>
                <View>
                    <StyledText className="text-xl font-bold text-white text-center">Event Log</StyledText>
                    <StyledView className="flex-row items-center justify-center gap-1">
                        <StyledView className={`w-2 h-2 rounded-full ${status === 'Live' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        <StyledText className="text-gray-500 text-xs">{status}</StyledText>
                    </StyledView>
                </View>
                <StyledView className="w-10" />
            </StyledView>

            <StyledScrollView
                className="flex-1 p-4"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEvents(); }} tintColor="#fff" />}
            >
                {events.length === 0 ? (
                    <StyledView className="items-center justify-center mt-20 opacity-50">
                        <ShieldAlert size={48} color="#475569" />
                        <StyledText className="text-gray-500 mt-4 text-center">Waiting for real-time events...</StyledText>
                        <StyledText className="text-gray-600 text-xs mt-2 text-center max-w-[200px]">Events occurring while you are on this screen will appear here.</StyledText>
                    </StyledView>
                ) : (
                    events.map((evt, index) => (
                        <StyledView key={index} className="bg-slate-900 p-3 rounded-xl mb-3 border border-slate-800 flex-row gap-3">
                            <StyledView className="mt-1">
                                {getIcon(evt.type || evt.Type || evt.ActivityType)}
                            </StyledView>
                            <StyledView className="flex-1">
                                <StyledView className="flex-row justify-between mb-1">
                                    <StyledText className={`font-bold text-sm ${getSeverityColor(evt.type || evt.ActivityType, evt.details)}`}>
                                        {evt.type || evt.Type || evt.ActivityType || 'Unknown Event'}
                                    </StyledText>
                                    <StyledText className="text-gray-600 text-[10px] font-mono">
                                        {new Date(evt.timestamp || evt.Timestamp).toLocaleTimeString()}
                                    </StyledText>
                                </StyledView>
                                <StyledText className="text-gray-300 text-xs break-all" numberOfLines={2}>
                                    {evt.details || evt.Details || evt.ProcessName || evt.WindowTitle || evt.Url}
                                </StyledText>
                                <StyledText className="text-gray-600 text-[10px] mt-1">
                                    Agent: {evt.agentId || evt.AgentId}
                                </StyledText>
                            </StyledView>
                        </StyledView>
                    ))
                )}
                <StyledView className="h-20" />
            </StyledScrollView>
        </StyledView>
    );
}
