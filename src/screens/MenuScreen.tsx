import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { styled } from 'nativewind';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, Users, Shield, Server, Monitor, Mail, Share2,
    Image as ImageIcon, Mic, List, FileText, Brain, ShieldCheck,
    CreditCard, Settings, LogOut, ChevronRight,
} from 'lucide-react-native';

const StyledView = styled(View);
const StyledText = styled(Text);
const StyledTouchableOpacity = styled(TouchableOpacity);
const StyledScrollView = styled(ScrollView);

export default function MenuScreen() {
    const { user, logout } = useAuth();
    const navigation = useNavigation<any>();

    const handleLogout = async () => {
        Alert.alert(
            'Log Out',
            'Are you sure you want to log out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Log Out',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                        navigation.reset({
                            index: 0,
                            routes: [{ name: 'Login' }],
                        });
                    },
                },
            ]
        );
    };

    const handleNavigation = (item: any) => {
        if (item.route) {
            // Check if route exists in our stack (simplified check)
            const knownRoutes = ['Home', 'Agents', 'Policies', 'SystemAudit', 'AgentDetail', 'AddAgent', 'Settings', 'Productivity', 'Reports', 'EventLog', 'Users', 'Tenants', 'CentralServer', 'Billing', 'MailProcessing', 'IcapServer', 'ImageRecognition', 'SpeechRecognition'];
            if (knownRoutes.includes(item.route)) {
                navigation.navigate(item.route);
            } else {
                Alert.alert('Available Soon', 'This feature is not yet available in the mobile version.');
            }
        } else {
            Alert.alert('Coming Soon', 'This feature is coming soon.');
        }
    };

    const allMenuItems = [
        { name: 'App Dashboard', icon: LayoutDashboard, route: 'Home', desc: 'Overview', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
        { name: 'My Dashboard', icon: LayoutDashboard, route: 'Home', roles: ['Analyst'] },
        { name: 'Central Server', icon: Server, route: 'CentralServer', roles: ['SuperAdmin'] },
        { name: 'Users & Privileges', icon: Users, route: 'Users', roles: ['SuperAdmin', 'TenantAdmin'] },
        { name: 'Tenants', icon: Share2, route: 'Tenants', roles: ['SuperAdmin'] },
        { name: 'Agents', icon: Monitor, route: 'Agents', desc: 'Manage Endpoints', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
        { name: 'Add Agent', icon: Monitor, route: 'AddAgent', desc: 'Install New Agent', roles: ['SuperAdmin', 'TenantAdmin'] },
        { name: 'Mail Processing', icon: Mail, route: 'MailProcessing', roles: ['SuperAdmin'] },
        { name: 'ICAP Server', icon: Share2, route: 'IcapServer', roles: ['SuperAdmin'] },
        { name: 'Image Recognition', icon: ImageIcon, route: 'ImageRecognition', roles: ['SuperAdmin'] },
        { name: 'Speech Recognition', icon: Mic, route: 'SpeechRecognition', roles: ['SuperAdmin'] },
        { name: 'Event Log', icon: List, route: 'EventLog', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
        { name: 'System Audit', icon: ShieldCheck, route: 'SystemAudit', desc: 'View Logs', roles: ['SuperAdmin', 'TenantAdmin'] },
        { name: 'Employee Pulse', icon: Brain, route: 'Productivity', desc: 'Productivity Analytics', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
        { name: 'Reports', icon: FileText, route: 'Reports', desc: 'Download Reports', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
        { name: 'Billing', icon: CreditCard, route: 'Billing', roles: ['TenantAdmin'] },
        { name: 'DLP Policies', icon: Shield, route: 'Policies', desc: 'Security Rules', roles: ['SuperAdmin', 'TenantAdmin'] },
        { name: 'Settings', icon: Settings, route: 'Settings', desc: 'App Configuration', roles: ['SuperAdmin', 'TenantAdmin', 'Analyst'] },
    ];

    const currentRole = user?.role || 'Analyst';
    const menuItems = allMenuItems.filter(item => item.roles.includes(currentRole));

    return (
        <StyledView className="flex-1 bg-slate-950">
            {/* Header / Sidebar Top */}
            <StyledView className="p-6 pt-12 bg-slate-900 border-b border-gray-800">
                <StyledView className="flex-row items-center justify-between mb-6">
                    <StyledText className="text-2xl font-bold text-transparent text-blue-400">
                        Watch Sec
                    </StyledText>
                    <StyledTouchableOpacity onPress={() => navigation.goBack()} className="bg-slate-800 p-2 rounded-full">
                        <StyledText className="text-gray-400 font-bold">✕</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>

                {/* User Info Card */}
                <StyledView className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 flex-row items-center">
                    <StyledView className="w-10 h-10 rounded-full bg-blue-600 items-center justify-center mr-3">
                        <StyledText className="text-white font-bold text-lg">
                            {user?.username?.charAt(0).toUpperCase() || 'U'}
                        </StyledText>
                    </StyledView>
                    <StyledView>
                        <StyledText className="text-white font-bold">{user?.username || 'User'}</StyledText>
                        <StyledText className="text-green-400 text-xs">{currentRole}</StyledText>
                    </StyledView>
                    <StyledView className="flex-1 items-end">
                        <StyledView className="bg-purple-900/50 px-2 py-1 rounded">
                            <StyledText className="text-purple-300 text-[10px] font-bold">
                                {user?.tenantId ? 'TENANT' : 'GLOBAL'}
                            </StyledText>
                        </StyledView>
                    </StyledView>
                </StyledView>
            </StyledView>

            {/* Menu Items */}
            <StyledScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
                {menuItems.map((item, index) => (
                    <StyledTouchableOpacity
                        key={index}
                        onPress={() => handleNavigation(item)}
                        className="flex-row items-center p-4 mb-2 rounded-xl active:bg-slate-800 border border-transparent active:border-slate-700"
                    >
                        <StyledView className="mr-4 opacity-80">
                            <item.icon size={20} color="#94a3b8" />
                        </StyledView>
                        <StyledView className="flex-1">
                            <StyledText className="text-gray-300 font-medium text-base">{item.name}</StyledText>
                            {item.desc && <StyledText className="text-gray-600 text-[10px]">{item.desc}</StyledText>}
                        </StyledView>
                        <ChevronRight size={16} color="#475569" />
                    </StyledTouchableOpacity>
                ))}

                {/* Fixed Logout Button at bottom of scroll */}
                <StyledView className="mt-6 mb-8 pt-6 border-t border-slate-800">
                    <StyledTouchableOpacity
                        onPress={handleLogout}
                        className="flex-row items-center justify-center bg-red-900/10 p-4 rounded-xl border border-red-900/30 active:bg-red-900/20"
                    >
                        <LogOut size={18} color="#ef4444" style={{ marginRight: 8 }} />
                        <StyledText className="text-red-500 font-bold">Log Out</StyledText>
                    </StyledTouchableOpacity>
                </StyledView>
            </StyledScrollView>
        </StyledView>
    );
}
