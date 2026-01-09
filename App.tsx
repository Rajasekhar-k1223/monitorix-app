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
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import AgentsScreen from './src/screens/AgentsScreen';
import AgentDetailScreen from './src/screens/AgentDetailScreen';
import PoliciesScreen from './src/screens/PoliciesScreen';
import PolicyFormScreen from './src/screens/PolicyFormScreen';
import AddAgentScreen from './src/screens/AddAgentScreen';
import SystemAuditScreen from './src/screens/SystemAuditScreen';
import MenuScreen from './src/screens/MenuScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ProductivityScreen from './src/screens/ProductivityScreen';
import ReportsScreen from './src/screens/ReportsScreen';

const Stack = createNativeStackNavigator();

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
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
          <Stack.Screen name="Reports" component={ReportsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
