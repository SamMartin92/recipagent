import { ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useProfile } from "@/context/profile";

export default function TastesScreen() {
  const { profile, setProfile } = useProfile();

  function setNotes(notes: string) {
    setProfile((prev) => ({ ...prev, notes }));
  }

  // The stack header already covers the top, so only the bottom edge needs the safe area.
  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>
          Foods you love or avoid. Suggestions and recipes take these into account.
        </Text>
        <TextInput
          style={[styles.input, styles.notes]}
          placeholder="Add your tastes here. e.g. Don't like spicy food. Avoid processed ingredients."
          placeholderTextColor="#8a8a8a"
          value={profile.notes}
          onChangeText={setNotes}
          multiline
          maxLength={500}
          textAlignVertical="top"
        />
        <Text style={styles.counter}>{profile.notes.length}/500</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  content: { paddingHorizontal: 16, paddingBottom: 48 },
  hint: { fontSize: 14, color: "#666666", marginTop: 16, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#1a1a1a",
  },
  notes: { minHeight: 120 },
  counter: { fontSize: 12, color: "#666666", marginTop: 4 },
});
