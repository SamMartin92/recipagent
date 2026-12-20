import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Pressable, Text, useColorScheme } from 'react-native';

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

// Replaces the default header back button so we can show a "<" next to the label on every platform.
function RecipeBackButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <Pressable style={{ paddingHorizontal: 12 }} onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Back to ${label}`}>
      <Text style={{ fontSize: 17, color: '#007AFF' }}>{`< ${label}`}</Text>
    </Pressable>
  );
}

function RootNavigator() {
  const { token, loading, needsSetup } = useAuth();
  const router = useRouter();
  console.log("auth:", { token, loading });

  // When the guard flips, Expo Router picks the landing screen itself and
  // it chose "setup/diet", so start set-up on the first step explicitly.
  useEffect(() => {
    if (token && needsSetup) router.replace("/setup/basics");
  }, [token, needsSetup]);

  if (loading) {
    return null;
  }
  return (
    <Stack>
      {/* Set-up for new accounts. When finishSetup() flips needsSetup to false,
          Stack.Protected redirects to the first screen that is allowed: Home. */}
      <Stack.Protected guard={!!token && needsSetup}>
        <Stack.Screen name="setup/basics" options={{ headerShown: false }} />
        <Stack.Screen name="setup/diet" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!token && !needsSetup}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="recipe"
          options={({ route }) => {
            const label = recipeBackTitle(route.params as { favouriteId?: string } | undefined);
            return {
              title: 'Recipe',
              headerBackTitle: label,
              headerLeft: () => <RecipeBackButton label={label} />,
            };
          }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}