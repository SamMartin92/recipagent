import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import { useAuth } from "@/context/auth";
import { useProfile } from "@/context/profile";
import { SUGGESTED_BASICS } from "@/types/profile";

// Set-up step 1 for a new account: choose what is always in the kitchen.
export default function SetupBasicsScreen() {
  const { profile, setProfile } = useProfile();
  const { finishSetup } = useAuth();
  const [newBasic, setNewBasic] = useState("");

  function addBasic(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setProfile((prev) => {
      const exists = prev.basics.some((b) => b.toLowerCase() === trimmed.toLowerCase());
      return exists ? prev : { ...prev, basics: [...prev.basics, trimmed] };
    });
  }

  function addTypedBasic() {
    addBasic(newBasic);
    setNewBasic("");
  }

  function removeBasic(name: string) {
    setProfile((prev) => ({ ...prev, basics: prev.basics.filter((b) => b !== name) }));
  }

  // Worked out on every render rather than kept in state, so it can't get out
  // of step with the basics: adding one hides it, removing it brings it back.
  const suggestions = SUGGESTED_BASICS.filter(
    (s) => !profile.basics.some((b) => b.toLowerCase() === s.toLowerCase()),
  );

  return (
    <SafeAreaView style={styles.screen}>
      {/* "handled" lets a tap on a button work while the keyboard is open. */}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Basic ingredients</Text>
        <Text style={styles.hint}>
          Add some basics which are always in your kitchen. Oil, Salt and Pepper are already there.
        </Text>
        <View style={styles.chips}>
          {profile.basics.map((b) => (
            <Pressable key={b} style={styles.chip} onPress={() => removeBasic(b)}>
              <Text style={styles.chipText}>{b} ✕</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>Add some more ingredients which are ever present</Text>
        <View style={styles.chips}>
          {suggestions.map((s) => (
            <Pressable key={s} style={styles.chip} onPress={() => addBasic(s)}>
              <Text style={styles.chipText}>{s}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            placeholder="Add a basic, e.g. butter"
            placeholderTextColor="#8a8a8a"
            value={newBasic}
            onChangeText={setNewBasic}
            onSubmitEditing={addTypedBasic}
            returnKeyType="done"
          />
          <Pressable style={styles.addButton} onPress={addTypedBasic}>
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>

        <Pressable style={styles.primaryButton} onPress={() => router.push("/setup/diet")}>
          <Text style={styles.primaryButtonText}>Next</Text>
        </Pressable>
        <Pressable style={styles.skipButton} onPress={finishSetup}>
          <Text style={styles.skipButtonText}>Skip</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const GREEN = "#2f7d4f";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  // maxWidth stops the screen stretching on a PC; phones are narrower, so they're unaffected.
  content: { paddingHorizontal: 16, paddingBottom: 48, width: "100%", maxWidth: 448, alignSelf: "center" },
  heading: { fontSize: 18, fontWeight: "700", color: "#1a1a1a", marginTop: 24, marginBottom: 4 },
  hint: { fontSize: 14, color: "#666666", marginBottom: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8, marginBottom: 12 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#d0d0d0",
    backgroundColor: "#f7f7f7",
  },
  chipText: { fontSize: 15, color: "#1a1a1a" },
  addRow: { flexDirection: "row", gap: 8 },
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
  addButton: { justifyContent: "center", paddingHorizontal: 16, borderRadius: 10, backgroundColor: "#1a1a1a" },
  addButtonText: { color: "#ffffff", fontWeight: "600" },
  primaryButton: { marginTop: 32, paddingVertical: 14, borderRadius: 10, backgroundColor: GREEN, alignItems: "center" },
  primaryButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  skipButton: { marginTop: 12, paddingVertical: 12, alignItems: "center" },
  skipButtonText: { color: "#666666", fontSize: 16 },
});
