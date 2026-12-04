import React, { useEffect, useState } from "react";
import { View, Text, Linking } from "react-native";
import { client } from "./client";
import { Action, Card, Fields, Title, ui } from "./native-ui";
import { checked, useRows, write, type Row } from "./data";
import { uploadDocument } from "./documents";
export function AccountTools({
  screen,
  user,
  me,
  navigate,
}: {
  screen: string;
  user: string;
  me: Row;
  navigate: (screen: string) => void;
}) {
  const notices = useRows("notifications", { user_id: user }),
    verification = useRows("verification_requests"),
    reports = useRows("reports");
  const [admin, setAdmin] = useState(false),
    [permissionError, setPermissionError] = useState(""),
    [document, setDocument] = useState<string | null>(null),
    [done, setDone] = useState("");
  useEffect(() => {
    let active = true;
    void checked(client!.rpc("admin_status"))
      .then((r) => {
        if (active) setAdmin(r === true);
      })
      .catch((e) => {
        if (active) setPermissionError(e.message);
      });
    return () => {
      active = false;
    };
  }, [user]);
  return (
    <View style={{ gap: 16 }}>
      {!!done && <Text accessibilityLiveRegion="polite">{done}</Text>}
      {screen === "notifications" && (
        <>
          <Title>Notifications</Title>
          <Text style={ui.error}>{notices.error}</Text>
          <Action
            label="Refresh notifications"
            secondary
            run={notices.refresh}
          />
          {notices.data.map((n) => (
            <Card key={n.id}>
              <Title>{n.title}</Title>
              <Text>{n.body}</Text>
              <Text>{n.read_at ? "Read" : "Unread"}</Text>
              <Action
                label="Mark read"
                secondary
                run={async () => {
                  await write(
                    "notifications",
                    "update",
                    { read_at: new Date().toISOString() },
                    { id: n.id },
                  );
                  await notices.refresh();
                }}
              />
              <Action
                label="Open"
                run={() =>
                  navigate(
                    n.href?.includes("message")
                      ? "inbox"
                      : n.href?.includes("job")
                        ? "jobs"
                        : n.href?.includes("booking")
                          ? "bookings"
                          : n.href?.includes("network")
                            ? "network"
                            : "work",
                  )
                }
              />
            </Card>
          ))}
        </>
      )}
      {screen === "settings" && (
        <>
          <Title>Account & settings</Title>
          <Card>
            <Fields
              fields={[
                {
                  key: "language",
                  label: "Preferred content language",
                  value: me.language ?? "en",
                  choices: ["en", "hi", "mr", "ur"],
                },
              ]}
              label="Save preference"
              onSave={async (v) => {
                await write("profiles", "update", v, { id: user });
                setDone(
                  "Preference saved. Native interface is currently English.",
                );
              }}
            />
          </Card>
          <Card>
            <Fields
              fields={[
                { key: "password", label: "New password", secure: true },
              ]}
              label="Change password"
              onSave={async (v) => {
                if (v.password.length < 12)
                  throw new Error("Use at least 12 characters.");
                await checked(
                  client!.auth.updateUser({ password: v.password }),
                );
                setDone("Password updated.");
              }}
            />
          </Card>
          <Action
            label="Sign out"
            secondary
            run={async () => {
              const r = await client!.auth.signOut();
              if (r.error) throw r.error;
            }}
          />
          <Text>
            For account deletion or data export, send a support request. Do not
            include passwords or identity documents.
          </Text>
          <Action label="Help & support" run={() => navigate("support")} />
        </>
      )}
      {screen === "support" && (
        <Card>
          <Title>Help & support</Title>
          <Fields
            fields={[
              { key: "subject", label: "Subject" },
              { key: "body", label: "How can we help?", multiline: true },
            ]}
            label="Send support request"
            onSave={async (v) => {
              await write("support_tickets", "insert", { ...v, user_id: user });
              setDone("Support request submitted.");
            }}
          />
        </Card>
      )}
      {screen === "verification" && (
        <>
          <Title>Verification</Title>
          <Text>
            Optional documents stay private to you and authorized reviewers. No
            certificate is required to use WorkSays.
          </Text>
          <Action
            label="Choose PDF or document image"
            secondary
            run={async () => {
              const r = await uploadDocument(user);
              if (r) setDocument(r.path);
            }}
          />
          {document && <Text>Document selected</Text>}
          <Fields
            fields={[
              {
                key: "kind",
                label: "Document type",
                choices: ["skill", "license", "company", "identity"],
              },
            ]}
            label="Submit for review"
            onSave={async (v) => {
              if (!document) throw new Error("Choose a PDF or document image.");
              await write("verification_requests", "insert", {
                ...v,
                user_id: user,
                document_path: document,
                status: "pending",
                review_note: "",
              });
              setDocument(null);
              await verification.refresh();
              setDone("Submitted for review.");
            }}
          />
          {verification.data
            .filter((v) => v.user_id === user)
            .map((v) => (
              <Card key={v.id}>
                <Text>
                  {v.kind} · {v.status}
                </Text>
                <Text>{v.review_note}</Text>
              </Card>
            ))}
          <Text style={ui.error}>{verification.error}</Text>
        </>
      )}
      {screen === "admin" &&
        (!admin ? (
          <Card>
            <Title>Administrator access required</Title>
            <Text>
              {permissionError ||
                "This account has no server-assigned administrator role."}
            </Text>
          </Card>
        ) : (
          <>
            <Title>Administration</Title>
            {verification.data
              .filter((v) => v.status === "pending")
              .map((v) => (
                <Card key={v.id}>
                  <Title>{v.kind} verification</Title>
                  <Text>{v.user_id}</Text>
                  <Action
                    label="View private document"
                    secondary
                    run={async () => {
                      const r = await checked(
                        client!.storage
                          .from("worksays-verification")
                          .createSignedUrl(v.document_path, 60),
                      );
                      await Linking.openURL(r.signedUrl);
                    }}
                  />
                  <Fields
                    fields={[
                      {
                        key: "status",
                        label: "Decision",
                        choices: ["approved", "rejected"],
                      },
                      {
                        key: "review_note",
                        label: "Review note",
                        multiline: true,
                      },
                    ]}
                    label="Record review"
                    onSave={async (values) => {
                      if (values.review_note.length < 10)
                        throw new Error(
                          "Explain the review in at least 10 characters.",
                        );
                      await write("verification_requests", "update", values, {
                        id: v.id,
                      });
                      await verification.refresh();
                    }}
                  />
                </Card>
              ))}
            {reports.data.map((r) => (
              <Card key={r.id}>
                <Text>
                  {r.target_type} · {r.reason} · {r.status}
                </Text>
                <Action
                  label="Mark report reviewed"
                  run={async () => {
                    await write(
                      "reports",
                      "update",
                      { status: "reviewed" },
                      { id: r.id },
                    );
                    await reports.refresh();
                  }}
                />
              </Card>
            ))}
          </>
        ))}
    </View>
  );
}
