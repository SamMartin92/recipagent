import { useLocalSearchParams } from "expo-router";
import { useEffect, useState, useRef } from "react";
import type { ComponentRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { getRecipe } from "@/api/recipes";
import { addFavourite, deleteFavourite, fetchFavourite } from "@/api/server";
import type { Suggestion } from "@/types/recipe";
import { useChats } from "@/context/chats";
import { useProfile } from "@/context/profile";
import { useAuth } from "@/context/auth";
import { notify } from "@/lib/notify";

// Opened from a suggestion card. Params arrive as strings, so the card and
// ingredients are passed as JSON and parsed back here.
export default function RecipeScreen() {
  const params = useLocalSearchParams<{ suggestion: string; ingredients: string; favouriteId?: string; maxPots?: string; oven?: string; chopping?: string }>();
  const { token }= useAuth();
  const { profile } = useProfile();
  const { sessions, openSession, setSavedId, keyForFavourite, sendMessage } = useChats();

  // Which session this screen shows. Lazy initial state: the function runs
  // once, on the first render, so the key never changes while the screen is open.
  // The diet and basics are part of it: changing them must give a new recipe.
  const [sessionKey] = useState(() =>
    params.favouriteId
      ? keyForFavourite(Number(params.favouriteId))
      : JSON.stringify([
          params.suggestion,
          params.ingredients,
          params.maxPots,
          params.oven,
          params.chopping,
          profile.basics,
          profile.diets,
        ])
  );
  // Undefined until the recipe has loaded.
  const session = sessions[sessionKey];
  const exists = session !== undefined;
  const recipe = session?.recipe;
  const ingredients = session?.ingredients ?? [];
  const savedId = session?.savedId ?? null;
  const messages = session?.messages ?? [];
  const sending = session?.sending ?? false;

  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // A ref, not state: scrolling updates it often and nothing needs a re-render.
  const nearBottom = useRef(true);


  useEffect(() => {
    if (!token || exists) return; // already loaded: no second LLM call
    // Opened from Favourites: load the saved copy, no LLM call needed.
    if (params.favouriteId) {
      fetchFavourite(token, Number(params.favouriteId))
        .then((fav) => {
          openSession(sessionKey, { recipe: fav.recipe, ingredients: fav.ingredients, savedId: fav.id });
        })
        .catch((err) => setError(String(err)));
      return;
    }

    // Opened from a suggestion card: generate the recipe.
    const suggestion = JSON.parse(params.suggestion!) as Suggestion;
    const list = JSON.parse(params.ingredients!) as string[];
    getRecipe(token, suggestion, list, profile, Number(params.maxPots ?? 3), params.oven !== "0", Number(params.chopping ?? 4))
      .then((loaded) => openSession(sessionKey, { recipe: loaded, ingredients: list, savedId: null }))
      .catch((err) => setError(String(err)));
    // `profile` is deliberately left out: editing the profile must not
    // regenerate (and replace) the recipe on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.favouriteId, params.suggestion, params.ingredients, params.maxPots, params.oven, params.chopping, token, exists]);

  function send() {
    const text = input.trim();
    if (!text || !recipe || sending) return;
    setInput("");
    nearBottom.current = true; // jump down to follow the new reply
    sendMessage(sessionKey, text);
  }

  // Remembers whether the user is at (or within 80px of) the end.
  function trackScrollPosition({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    nearBottom.current = contentSize.height - layoutMeasurement.height - contentOffset.y <= 80;
  }

  // Follows new content, unless the user has scrolled up to read something.
  function followNewContent() {
    if (!nearBottom.current) return;
    // No animation during a reply: overlapping animations stutter.
    scrollViewRef.current?.scrollToEnd({ animated: !sending });
  }

  async function toggleFavourite() {
    if (!token || !recipe) return;
    try {
      if (savedId) {
        await deleteFavourite(token, savedId);
        setSavedId(sessionKey, null);
      } else {
        const { id } = await addFavourite(token, recipe, ingredients);
        setSavedId(sessionKey, id);
      }
    } catch (err) {
      notify("Couldn't update favourites", String(err));
    }
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Couldn&apos;t load the recipe.{"\n"}{error}</Text>
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.muted}>Writing your recipe…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={100} // roughly the header height, so the input clears the keyboard
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled"
        onScroll={trackScrollPosition}
        scrollEventThrottle={16} // report the position about once per frame
        onContentSizeChange={followNewContent}
      >
        <Text style={styles.title}>{recipe.title}</Text>
        <Text style={styles.meta}>
          {recipe.minutes} min · serves {recipe.servings}
        </Text>
        <Pressable onPress={toggleFavourite} style={styles.saveButton}>
          <Text style={styles.saveText}>{savedId ? "★ Saved" : "☆ Save to favourites"}</Text>
        </Pressable>
        <Text style={styles.heading}>Ingredients</Text>
        {recipe.ingredients.map((item, i) => (
          <Text key={i} style={styles.body}>• {item}</Text>
        ))}

        <Text style={styles.heading}>Method</Text>
        {recipe.steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <Text style={styles.stepNumber}>{i + 1}</Text>
            <Text style={[styles.body, styles.stepText]}>{step}</Text>
          </View>
        ))}

        {messages.length > 0 && <Text style={styles.heading}>Chat</Text>}
        {messages.map((m, i) => (
          <View
            key={i}
            style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.botBubble]}
          >
            <Text style={m.role === "user" ? styles.userText : styles.body}>{m.content}</Text>
          </View>
        ))}
        {/* Spinner only until the first text of the reply arrives. */}
        {sending && messages.at(-1)?.role === "user" && <ActivityIndicator style={styles.typing} />}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask or tweak, e.g. make it serve 4"
          placeholderTextColor="#8a8a8a"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={send}
          returnKeyType="send"
          editable={!sending}
        />
        <Pressable
          style={[styles.sendButton, (!input.trim() || sending) && styles.disabled]}
          onPress={send}
          disabled={!input.trim() || sending}
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const GREEN = "#2f7d4f";

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#ffffff" },
  screen: { padding: 16, paddingBottom: 24 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, backgroundColor: "#ffffff" },
  title: { fontSize: 26, fontWeight: "700", color: "#1a1a1a" },
  meta: { fontSize: 14, color: GREEN, fontWeight: "600", marginTop: 4 },
  heading: { fontSize: 18, fontWeight: "700", color: "#1a1a1a", marginTop: 24, marginBottom: 8 },
  body: { fontSize: 16, lineHeight: 24, color: "#1a1a1a" },
  step: { flexDirection: "row", gap: 12, marginBottom: 12 },
  stepNumber: { fontSize: 16, fontWeight: "700", color: GREEN, width: 20 },
  stepText: { flex: 1 },
  muted: { fontSize: 15, color: "#666666" },
  error: { fontSize: 15, color: "#b00020", textAlign: "center" },
  bubble: { borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 8, maxWidth: "85%" },
  userBubble: { alignSelf: "flex-end", backgroundColor: GREEN },
  botBubble: { alignSelf: "flex-start", backgroundColor: "#f0f0f0" },
  userText: { fontSize: 16, lineHeight: 22, color: "#ffffff" },
  typing: { alignSelf: "flex-start", marginTop: 4 },
  inputRow: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e5e5",
    backgroundColor: "#ffffff",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#1a1a1a",
  },
  sendButton: { justifyContent: "center", paddingHorizontal: 16, borderRadius: 10, backgroundColor: GREEN },
  sendText: { color: "#ffffff", fontWeight: "600" },
  disabled: { opacity: 0.4 },
  saveButton: { alignSelf: "flex-start", marginTop: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: GREEN },
  saveText: { color: GREEN, fontWeight: "600", fontSize: 15 },
});