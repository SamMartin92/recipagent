import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/context/auth';
import { ProfileProvider } from "@/context/profile";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AuthProvider>
      <ProfileProvider>
       <RootNavigator />
      </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}



// By default the back label is the previous route's name, which for the tab group is "(tabs)".
// Profile pushes Recipe with `favouriteId`; Home pushes it with `suggestion`/`ingredients`.
function recipeBackTitle(params?: { favouriteId?: string }): string {
  return params?.favouriteId ? 'Profile' : 'Home';
}

function RootNavigator() {
  const { token,loading } = useAuth();
  console.log("auth:", { token, loading });
  if (loading) {
    return null;
  }
  return (
    <Stack>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="recipe"
          options={({ route }) => ({
            title: 'Recipe',
            headerBackTitle: recipeBackTitle(route.params as { favouriteId?: string } | undefined),
          })}
        />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}