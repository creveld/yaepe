import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QueryClientProvider } from 'react-query';
import { ThemeProvider } from 'styled-components/native';
import { useTranslation } from 'react-i18next';

import MainScreen from './src/screens/MainScreen';
import CardEditScreen from './src/screens/CardEditScreen';
import ThemeToggleButton from './src/components/ThemeToggleButton';
import { monochromeDark, monochromeLight } from './src/themes/material3';
import { SCREEN_PADDING } from './src/themes/spacing';
import { FONT } from './src/themes/font';
import { ActiveCardProvider } from './src/state/ActiveCardContext';
import type { RootStackParams } from './src/navigation/types';
import { queryClient } from './src/queryClient';

import './src/locales/i18n';

const Stack = createNativeStackNavigator<RootStackParams>();

const THEME_KEY = 'theme';

const App = () => {
  const { t } = useTranslation();
  const systemColorScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemColorScheme === 'dark');

  // True once the user has picked a theme manually; until then the app follows
  // the system scheme, and a stored preference always wins over both.
  const userOverrideRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then(saved => {
        if (saved === 'dark' || saved === 'light') {
          userOverrideRef.current = true;
          setIsDarkMode(saved === 'dark');
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!userOverrideRef.current) {
      setIsDarkMode(systemColorScheme === 'dark');
    }
  }, [systemColorScheme]);

  const theme = isDarkMode ? monochromeDark : monochromeLight;

  const toggleTheme = useCallback(() => {
    userOverrideRef.current = true;
    setIsDarkMode(prev => !prev);
  }, []);

  // Persist the theme once the user has expressed a preference.
  useEffect(() => {
    if (userOverrideRef.current) {
      AsyncStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light').catch(
        () => undefined,
      );
    }
  }, [isDarkMode]);

  const screenOptions = useMemo(
    () => ({
      animation: 'slide_from_right' as const,
      headerStyle: { backgroundColor: theme.colors.surface },
      headerTintColor: theme.colors.onSurface,
      // The native stack insets the title by 16; body content uses 24, so the
      // title container is aligned to the same edge as everything else.
      headerTitleContainerStyle: { paddingHorizontal: SCREEN_PADDING },
      headerTitleStyle: {
        color: theme.colors.onSurface,
        fontFamily: FONT.semibold,
      },
      // eslint-disable-next-line react/no-unstable-nested-components
      headerRight: () => (
        <ThemeToggleButton
          isDarkMode={isDarkMode}
          color={theme.colors.onSurface}
          onPress={toggleTheme}
        />
      ),
    }),
    [theme, isDarkMode, toggleTheme],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <ActiveCardProvider>
          <NavigationContainer>
            <StatusBar
              backgroundColor="transparent"
              barStyle={isDarkMode ? 'light-content' : 'dark-content'}
              translucent
            />
            <Stack.Navigator screenOptions={screenOptions}>
              <Stack.Screen
                name="Main"
                component={MainScreen}
                options={{ title: t('title.home') }}
              />
              <Stack.Screen
                name="Add"
                component={CardEditScreen}
                options={{ title: t('title.card_add') }}
              />
              <Stack.Screen
                name="Edit"
                component={CardEditScreen}
                options={{ title: t('title.card_edit') }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </ActiveCardProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
