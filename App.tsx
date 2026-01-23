/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import AgentsScreen from './src/screens/AgentsScreen';
import AgentDetailScreen from './src/screens/AgentDetailScreen';
import PoliciesScreen from './src/screens/PoliciesScreen';
import PolicyFormScreen from './src/screens/PolicyFormScreen';
import AddAgentScreen from './src/screens/AddAgentScreen';
import SystemAuditScreen from './src/screens/SystemAuditScreen';
import EventLogScreen from './src/screens/EventLogScreen';
import UsersScreen from './src/screens/UsersScreen';
import TenantsScreen from './src/screens/TenantsScreen';
import CentralServerScreen from './src/screens/CentralServerScreen';
import BillingScreen from './src/screens/BillingScreen';
import MailProcessingScreen from './src/screens/MailProcessingScreen';
import IcapServerScreen from './src/screens/IcapServerScreen';
import ImageRecognitionScreen from './src/screens/ImageRecognitionScreen';
import SpeechRecognitionScreen from './src/screens/SpeechRecognitionScreen';
import MenuScreen from './src/screens/MenuScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ProductivityScreen from './src/screens/ProductivityScreen';
import ReportsScreen from './src/screens/ReportsScreen';

const Stack = createNativeStackNavigator();

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Menu" component={MenuScreen} />
            <Stack.Screen name="Agents" component={AgentsScreen} />
            <Stack.Screen name="AddAgent" component={AddAgentScreen} />
            <Stack.Screen name="AgentDetail" component={AgentDetailScreen} />
            <Stack.Screen name="Policies" component={PoliciesScreen} />
            <Stack.Screen name="PolicyForm" component={PolicyFormScreen} />
            <Stack.Screen name="SystemAudit" component={SystemAuditScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Productivity" component={ProductivityScreen} />
            <Stack.Screen name="Tenants" component={TenantsScreen} />
            <Stack.Screen name="CentralServer" component={CentralServerScreen} />
            <Stack.Screen name="Reports" component={ReportsScreen} />
            <Stack.Screen name="EventLog" component={EventLogScreen} />
            <Stack.Screen name="Users" component={UsersScreen} />
            <Stack.Screen name="Billing" component={BillingScreen} />
            <Stack.Screen name="MailProcessing" component={MailProcessingScreen} />
            <Stack.Screen name="IcapServer" component={IcapServerScreen} />
            <Stack.Screen name="ImageRecognition" component={ImageRecognitionScreen} />
            <Stack.Screen name="SpeechRecognition" component={SpeechRecognitionScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
