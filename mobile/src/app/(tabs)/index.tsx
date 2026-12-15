import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import Slider from "@react-native-community/slider";
import { SafeAreaView } from "react-native-safe-area-context";

import { getSuggestions } from "../../api/recipes";
import { fetchIngredients, markIngredientsUsed, addIngredient as saveIngredient, Ingredient } from "@/api/server";
import { Suggestion } from "@/types/recipe";
import { useProfile } from "@/context/profile";
import { useAuth } from "@/context/auth";
import { notify } from "@/lib/notify";
import { Home, PageMargin } from "@/constants/theme";

const MIN_POTS = 1;
const MAX_POTS = 5;
// "Any" is one step above the real maximum. The Worker's potsLine() ignores
// anything above 5, so sending 6 means "no limit" and the proxy needs no change.
const ANY_POTS = MAX_POTS + 1;
// Word shown for each chopping level; index = level - 1.
const CHOPPING_LABELS = ["Minimal", "Light", "Some", "Any"];
// How many ingredients the "Most used" section shows.
const MOST_USED_COUNT = 12;

export default function IngredientsScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const { token } = useAuth();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [lastIngredients, setLastIngredients] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newItem, setNewItem] = useState("");
  const [loading, setLoading] = useState(false);
  // Screen state only: not saved to the server.
  const [maxPots, setMaxPots] = useState(ANY_POTS);
  const [oven, setOven] = useState(true);
  const [chopping, setChopping] = useState(4); // 4 = no limit
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null); // null = no recipe showing

  // Most-used first; ties sorted alphabetically.
  const sorted = [...ingredients].sort(
    (a, b) => b.useCount - a.useCount || a.name.localeCompare(b.name)
  );
  const mostUsed = sorted.slice(0, MOST_USED_COUNT);

  function toggle(name: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  }

  function remove(name: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(name);
      return next;
    });
  }

  function openProfile() {
    router.navigate("/profile");
  }

  function decreasePots() {
    setMaxPots((prev) => Math.max(MIN_POTS, prev - 1));
  }

  function increasePots() {
    setMaxPots((prev) => Math.min(ANY_POTS, prev + 1));
  }

  async function refresh() {
    if (!token) return;
    try {
      setIngredients(await fetchIngredients(token));
    } catch (err) {
      notify("Couldn't load ingredients", String(err));
    }
  }

  // Load once per login. State is set in the .then callback (not directly in
  // the effect body), which is what effects are meant for: reacting to an
  // external system (the server) finishing.
  useEffect(() => {
    if (!token) return;
    fetchIngredients(token)
      .then(setIngredients)
      .catch((err) => notify("Couldn't load ingredients", String(err)));
  }, [token]);

  async function addIngredient() {
    const name = newItem.trim();
    if (!name || !token) return;
    setNewItem("");
    await saveIngredient(token, name);
    await refresh();
    setSelected((prev) => new Set(prev).add(name));
  }

  async function suggestRecipe() {
    if (!token) return;
    if (selected.size === 0) {
      notify("Pick some ingredients first");
      return;
    }

    const chosen = [...selected];
    // Bump the use count of everything selected, so it moves up the list.
    if (token) {
      markIngredientsUsed(token, chosen).then(refresh);
    }
    setSelected(new Set());

    setLoading(true);

    try {
      const list = await getSuggestions(token, chosen, profile, maxPots, oven, chopping);
      setLastIngredients(chosen);
      setSuggestions(list);
    } catch (err) {
      notify("Couldn't get suggestions", String(err));
    } finally {
      setLoading(false);
    }
  }

  if (suggestions !== null) {
    return (
      <SafeAreaView style={[styles.screen, styles.suggestionsScreen]} edges={["top"]}>
        <Text style={styles.title}>Suggestions</Text>
        <ScrollView contentContainerStyle={styles.cardList}>
          {suggestions.map((s, index) => (
            <Pressable
              key={index}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/recipe",
                  params: {
                    suggestion: JSON.stringify(s),
                    ingredients: JSON.stringify(lastIngredients),
                    maxPots: String(maxPots),
                    oven: oven ? "1" : "0",
                    chopping: String(chopping),
                  },
                })
              }
            >
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardDescription}>{s.description}</Text>
              <Text style={styles.cardMeta}>{s.minutes} min</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.footer}>
          <Pressable style={styles.suggestButton} onPress={() => setSuggestions(null)}>
            <Text style={styles.suggestText}>Back to ingredients</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.wordmark}>foodbrɐin.</Text>
          <Pressable style={styles.profilePill} onPress={openProfile} hitSlop={8}>
            <Text style={styles.profilePillText}>Profile</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Most used</Text>
        <View style={styles.chipRow}>
          {mostUsed.map((item) => {
            const isSelected = selected.has(item.name);
            return (
              <Pressable
                key={item.name}
                onPress={() => toggle(item.name)}
                style={[styles.chip, isSelected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          placeholder="select your ingredients"
          placeholderTextColor={Home.border}
          value={newItem}
          onChangeText={setNewItem}
          onSubmitEditing={addIngredient}
          returnKeyType="done"
        />

        <Text style={styles.heading}>To Use</Text>
        <View style={styles.chipRow}>
          {[...selected].map((name) => (
            <Pressable
              key={name}
              onPress={() => remove(name)}
              accessibilityLabel={`Remove ${name}`}
              style={[styles.chip, styles.chipSelected]}
            >
              <Text style={[styles.chipText, styles.chipTextSelected]}>{name} ×</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={[styles.thinkButton, (selected.size === 0 || loading) && styles.dimmed]}
          onPress={suggestRecipe}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.thinkText}>Think for me</Text>
          )}
        </Pressable>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Level of chopping</Text>
          <Slider
            style={styles.choppingSlider}
            minimumValue={1}
            maximumValue={4}
            step={1}
            value={chopping}
            onValueChange={setChopping}
            minimumTrackTintColor={Home.green}
            maximumTrackTintColor={Home.trackOff}
            thumbTintColor={Home.green}
          />
          <Text style={styles.choppingValue}>{CHOPPING_LABELS[chopping - 1]}</Text>
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Pots/pans Max</Text>
          <Pressable
            style={[styles.potsButton, maxPots === MIN_POTS && styles.dimmed]}
            onPress={decreasePots}
            disabled={maxPots === MIN_POTS}
            hitSlop={6}
          >
            <Text style={styles.potsButtonText}>−</Text>
          </Pressable>
          <Text style={styles.potsValue}>{maxPots === ANY_POTS ? "Any" : maxPots}</Text>
          <Pressable
            style={[styles.potsButton, maxPots === ANY_POTS && styles.dimmed]}
            onPress={increasePots}
            disabled={maxPots === ANY_POTS}
            hitSlop={6}
          >
            <Text style={styles.potsButtonText}>+</Text>
          </Pressable>
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Can use oven</Text>
          <Switch
            value={oven}
            onValueChange={setOven}
            trackColor={{ true: Home.green, false: Home.trackOff }}
            thumbColor="#ffffff"
            // @ts-expect-error react-native-web-only prop
            activeThumbColor="#ffffff"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // The web tab bar sits on top of the page, so web needs room above the header.
  screen: {
    flex: 1,
    backgroundColor: Home.background,
    paddingTop: Platform.OS === "web" ? 72 : 0,
  },
  suggestionsScreen: { paddingHorizontal: PageMargin },
  content: { paddingHorizontal: PageMargin, paddingBottom: 24, gap: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  wordmark: { fontSize: 28, fontWeight: "700", color: Home.text },
  profilePill: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Home.text,
  },
  profilePillText: { fontSize: 16, color: Home.text },
  heading: { fontSize: 16, fontWeight: "600", color: Home.text },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Home.border,
    backgroundColor: Home.background,
  },
  chipSelected: { backgroundColor: Home.green, borderColor: Home.green },
  chipText: { fontSize: 16, color: Home.text },
  chipTextSelected: { color: "#ffffff", fontWeight: "600" },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: Home.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: Home.text,
    backgroundColor: Home.background,
  },
  thinkButton: {
    alignSelf: "stretch",
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: Home.green,
  },
  thinkText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  dimmed: { opacity: 0.4 },
  filterRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  filterLabel: { flex: 1, fontSize: 16, color: Home.text },
  // Narrow enough that "Level of chopping" fits on one line on a 375pt-wide phone.
  choppingSlider: { width: 96, height: 36 },
  choppingValue: { fontSize: 16, fontWeight: "600", color: Home.text, minWidth: 40, textAlign: "right" },
  potsButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: Home.text,
  },
  potsButtonText: { color: "#ffffff", fontSize: 20, fontWeight: "600" },
  potsValue: { fontSize: 16, fontWeight: "600", color: Home.text, minWidth: 36, textAlign: "center" },
  // Suggestions view
  title: { fontSize: 28, fontWeight: "700", color: "#1a1a1a", marginTop: 8 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 16,
    paddingBottom: 24,
  },
  suggestButton: {
    backgroundColor: Home.green,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  suggestText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  cardList: { gap: 12, paddingVertical: 16 },
  card: {
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 12,
    padding: 16,
    backgroundColor: "#f7f7f7",
  },
  cardTitle: { fontSize: 18, fontWeight: "600", color: "#1a1a1a", marginBottom: 4 },
  cardDescription: { fontSize: 15, color: "#444444", marginBottom: 8 },
  cardMeta: { fontSize: 13, color: Home.green, fontWeight: "600" },
});
