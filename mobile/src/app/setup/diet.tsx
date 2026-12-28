import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/auth";
import { useProfile } from "@/context/profile";
import { DIETS } from "@/types/profile";

// Set-up step 2 for a new account: choose a diet. Both buttons end set-up.
export default function SetupDietScreen() {
  const { profile, setProfile } = useProfile();
  const { finishSetup } = useAuth();

  function toggleDiet(name: string) {
    setProfile((prev) => ({
      ...prev,
      diets: prev.diets.includes(name)
        ? prev.diets.filter((d) => d !== name)
        : [...prev.diets, name],
    }));
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Any diet?</Text>
        <Text style={styles.hint}>Pick any that apply, or none.</Text>
        <View style={styles.chips}>
          {DIETS.map((d) => {
            const isSelected = profile.diets.includes(d);
            return (
              <Pressable
                key={d}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => toggleDiet(d)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable style={styles.primaryButton} onPress={finishSetup}>
          <Text style={styles.primaryButtonText}>Done</Text>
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
  chipSelected: { backgroundColor: GREEN, borderColor: GREEN },
  chipText: { fontSize: 15, color: "#1a1a1a" },
  chipTextSelected: { color: "#ffffff", fontWeight: "600" },
  primaryButton: { marginTop: 32, paddingVertical: 14, borderRadius: 10, backgroundColor: GREEN, alignItems: "center" },
  primaryButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  skipButton: { marginTop: 12, paddingVertical: 12, alignItems: "center" },
  skipButtonText: { color: "#666666", fontSize: 16 },
});
