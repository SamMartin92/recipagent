import { Alert, Platform } from "react-native";

// Shows a pop-up message. Alert.alert does nothing in a browser,
// so on web we use the browser's built-in alert instead.
export function notify(title: string, message?: string) {
  if (Platform.OS === "web") {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
}