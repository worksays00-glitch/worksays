import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
export const palette = {
  navy: "#112D3B",
  teal: "#08685E",
  lime: "#D7EF83",
  paper: "#F4F6F2",
  ink: "#172F38",
};
export const ui = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#DFE6DF",
  },
  title: { fontSize: 22, fontWeight: "700", color: palette.ink },
  body: { fontSize: 16, lineHeight: 24, color: palette.ink },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#8AA39E",
    borderRadius: 10,
    padding: 12,
    minHeight: 48,
    fontSize: 16,
    backgroundColor: "#fff",
    color: palette.ink,
  },
  button: {
    minHeight: 48,
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: { backgroundColor: "#E9F1EC" },
  error: { color: "#9E2828", fontSize: 16 },
  label: { fontSize: 16, fontWeight: "600", color: palette.ink },
});
export function Card({ children }: { children: React.ReactNode }) {
  return <View style={ui.card}>{children}</View>;
}
export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Text accessibilityRole="header" style={ui.title}>
      {children}
    </Text>
  );
}
export function Action({
  label,
  run,
  secondary = false,
  disabled = false,
}: {
  label: string;
  run: () => unknown | Promise<unknown>;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <View style={{ gap: 4 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={busy || disabled}
        style={[
          ui.button,
          secondary && ui.secondary,
          (busy || disabled) && { opacity: 0.5 },
        ]}
        onPress={async () => {
          setBusy(true);
          setError("");
          try {
            await run();
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : "Unable to complete. Please retry.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? (
          <ActivityIndicator />
        ) : (
          <Text
            style={{
              color: secondary ? palette.teal : "white",
              fontSize: 16,
              fontWeight: "600",
            }}
          >
            {label}
          </Text>
        )}
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={ui.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
export type Field = {
  key: string;
  label: string;
  value?: string;
  choices?: string[];
  optional?: boolean;
  multiline?: boolean;
  number?: boolean;
  secure?: boolean;
};
export function Fields({
  fields,
  label,
  onSave,
}: {
  fields: Field[];
  label: string;
  onSave: (values: Record<string, string>) => Promise<unknown>;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.value ?? ""])),
  );
  return (
    <View style={{ gap: 14 }}>
      {fields.map((f) => (
        <View key={f.key} style={{ gap: 6 }}>
          <Text style={ui.label}>
            {f.label}
            {f.optional ? " (optional)" : ""}
          </Text>
          {f.choices ? (
            <View style={ui.row}>
              {f.choices.map((v) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: values[f.key] === v }}
                  key={v}
                  onPress={() => setValues({ ...values, [f.key]: v })}
                  style={[
                    ui.button,
                    {
                      backgroundColor:
                        values[f.key] === v ? palette.lime : "#EEF3F0",
                    },
                  ]}
                >
                  <Text style={ui.body}>{v}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <TextInput
              accessibilityLabel={f.label}
              style={[
                ui.input,
                f.multiline && { minHeight: 100, textAlignVertical: "top" },
              ]}
              value={values[f.key]}
              onChangeText={(v) => setValues({ ...values, [f.key]: v })}
              multiline={f.multiline}
              secureTextEntry={f.secure}
              keyboardType={f.number ? "decimal-pad" : "default"}
              autoCapitalize={f.secure ? "none" : "sentences"}
            />
          )}
        </View>
      ))}
      <Action
        label={label}
        run={async () => {
          for (const f of fields)
            if (!f.optional && !values[f.key]?.trim())
              throw new Error("Enter " + f.label.toLowerCase() + ".");
          await onSave(values);
        }}
      />
    </View>
  );
}
