import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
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
// Favourites pushes Recipe with `favouriteId`; Home pushes it with `suggestion`/`ingredients`.
function recipeBackTitle(params?: { favouriteId?: string }): string {
  return params?.favouriteId ? 'Favourites' : 'Home';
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
          options={({ route }) => {
            const label = recipeBackTitle(route.params as { favouriteId?: string } | undefined);
            return {
              title: 'Recipe',
              headerBackTitle: label,
              headerLeft: () => <RecipeBackButton label={label} />,
            };
          }}
        />
        <Stack.Screen
          name="favourites"
          options={{
            title: 'Favourites',
            headerBackTitle: 'Profile',
            headerLeft: () => <RecipeBackButton label="Profile" />,
          }}
        />
        <Stack.Screen
          name="tastes"
          options={{
            title: 'My Tastes',
            headerBackTitle: 'Profile',
            headerLeft: () => <RecipeBackButton label="Profile" />,
          }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}