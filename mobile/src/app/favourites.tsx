import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { router, useFocusEffect } from "expo-router";

import { useAuth } from "@/context/auth";
import { fetchFavourites, type FavouriteSummary } from "@/api/server";

const GREEN = "#2f7d4f";

export default function FavouritesScreen() {
  const { token } = useAuth();
  const [favourites, setFavourites] = useState<FavouriteSummary[]>([]);

  // Reload every time this screen is shown, so unsaved recipes disappear.
  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      fetchFavourites(token)
        .then(setFavourites)
        .catch((err) => console.log("Couldn't load favourites:", err));
    }, [token])
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {favourites.length === 0 ? (
        <Text style={styles.hint}>Save a recipe to see it here.</Text>
      ) : (
        favourites.map((f) => (
          <Pressable
            key={f.id}
            style={styles.favourite}
            onPress={() => router.push({ pathname: "/recipe", params: { favouriteId: String(f.id) } })}
          >
            <Text style={styles.favouriteTitle}>{f.title}</Text>
            <Text style={styles.favouriteMeta}>{f.minutes} min</Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  content: { paddingHorizontal: 16, paddingBottom: 48 },
  hint: { fontSize: 14, color: "#666666", marginTop: 16, marginBottom: 12 },
  favourite: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#eeeeee" },
  favouriteTitle: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  favouriteMeta: { fontSize: 13, color: GREEN, marginTop: 2 },
});
