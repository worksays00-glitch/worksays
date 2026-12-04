import React, { useState, useEffect } from "react";
import { View, Text, Share, Linking } from "react-native";
import { Action, Card, Fields, Title, ui } from "./native-ui";
import { checked, useRows, write, type Row } from "./data";
import { client } from "./client";
import { StoredMedia } from "./Community";
export function OfficialFeed({
  user,
  saved = false,
}: {
  user: string;
  saved?: boolean;
}) {
  const posts = useRows("official_posts", { state: "published" }),
    engagements = useRows("official_engagements", {
      user_id: user,
      kind: "save",
    });
  return (
    <View style={{ gap: 16 }}>
      {posts.data
        .filter(
          (p) => !saved || engagements.data.some((e) => e.post_id === p.id),
        )
        .map((p) => (
          <OfficialPost key={p.id} post={p} user={user} />
        ))}
    </View>
  );
}
export function OfficialPost({ post, user }: { post: Row; user: string }) {
  const media = useRows("official_media", { post_id: post.id }),
    comments = useRows("official_comments", { post_id: post.id }),
    engagements = useRows("official_engagements", {
      post_id: post.id,
      user_id: user,
    }),
    votes = useRows("official_votes", { post_id: post.id, user_id: user });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [show, setShow] = useState(false),
    [report, setReport] = useState(false),
    [language, setLanguage] = useState("original");
  const translated =
    language === "original" ? post : (post.translations?.[language] ?? post);
  return (
    <Card>
      <Text>Official WorkSays · {post.kind}</Text>
      {Object.keys(post.translations ?? {}).length > 0 && (
        <View style={ui.row}>
          {["original", ...Object.keys(post.translations)].map((code) => (
            <Action
              key={code}
              label={code}
              secondary
              run={() => setLanguage(code)}
            />
          ))}
        </View>
      )}
      <Title>{translated.title}</Title>
      <Text style={ui.body}>{translated.body}</Text>
      {post.link_url && /^https:\/\//i.test(post.link_url) && (
        <Action
          label="Open related link"
          secondary
          run={() => Linking.openURL(post.link_url)}
        />
      )}
      {media.data
        .filter((m) => m.purpose === "attachment")
        .sort((a, b) => a.position - b.position)
        .map((m) => (
          <StoredMedia
            key={m.id}
            bucket="worksays-official"
            path={m.path}
            mime={m.mime}
            alt={m.alt}
          />
        ))}
      {post.kind === "poll" &&
        post.poll_options.map((v: string, i: number) => (
          <Action
            key={i}
            secondary
            label={(votes.data[0]?.choice === i ? "✓ " : "") + v}
            disabled={
              !!post.poll_ends_at && Date.parse(post.poll_ends_at) < now
            }
            run={async () => {
              await checked(
                client!
                  .from("official_votes")
                  .upsert({ post_id: post.id, user_id: user, choice: i }),
              );
              await votes.refresh();
            }}
          />
        ))}
      <View style={ui.row}>
        {["like", "save", "repost"].map((kind) => (
          <Action
            key={kind}
            secondary
            label={
              (engagements.data.some((e) => e.kind === kind) ? "Undo " : "") +
              kind
            }
            run={async () => {
              await write(
                "official_engagements",
                engagements.data.some((e) => e.kind === kind)
                  ? "delete"
                  : "insert",
                { post_id: post.id, user_id: user, kind },
                { post_id: post.id, user_id: user, kind },
              );
              await engagements.refresh();
            }}
          />
        ))}
      </View>
      <Action
        label="Share official post"
        secondary
        run={() =>
          Share.share({
            message: `${process.env.EXPO_PUBLIC_WEB_URL}/worksays?post=${post.id}`,
          })
        }
      />
      <Action label="Comments" secondary run={() => setShow(!show)} />
      {show && (
        <>
          {comments.data
            .filter((c) => !c.hidden)
            .map((c) => (
              <View key={c.id}>
                <Text>
                  {c.display_name}: {c.body}
                </Text>
                {c.user_id === user && (
                  <Action
                    label="Delete my comment"
                    secondary
                    run={async () => {
                      await write(
                        "official_comments",
                        "delete",
                        {},
                        { id: c.id },
                      );
                      await comments.refresh();
                    }}
                  />
                )}
              </View>
            ))}
          <Fields
            fields={[{ key: "body", label: "Your comment", multiline: true }]}
            label="Send comment"
            onSave={async (v) => {
              await write("official_comments", "insert", {
                ...v,
                post_id: post.id,
                user_id: user,
              });
              await comments.refresh();
            }}
          />
        </>
      )}
      <Action
        label="Report official post"
        secondary
        run={() => setReport(!report)}
      />
      {report && (
        <Fields
          fields={[{ key: "reason", label: "Report reason", multiline: true }]}
          label="Submit report"
          onSave={async (v) => {
            await write("official_reports", "insert", {
              ...v,
              post_id: post.id,
              user_id: user,
            });
            setReport(false);
          }}
        />
      )}
    </Card>
  );
}
export function Official({ user }: { user: string }) {
  const page = useRows("official_pages"),
    posts = useRows("official_posts", { state: "published" }),
    follows = useRows("official_follows", { user_id: user }),
    messages = useRows("official_messages", { user_id: user });
  return (
    <View style={{ gap: 16 }}>
      <Card>
        <Title>Official WorkSays</Title>
        <Text style={ui.body}>{page.data[0]?.tagline}</Text>
        <Text>{page.data[0]?.about}</Text>
        <Action
          label={follows.data.length ? "Unfollow WorkSays" : "Follow WorkSays"}
          run={async () => {
            await write(
              "official_follows",
              follows.data.length ? "delete" : "insert",
              { user_id: user },
              { user_id: user },
            );
            await follows.refresh();
          }}
        />
        {follows.data.length > 0 &&
          ["muted", "newsletter"].map((key) => (
            <Action
              key={key}
              secondary
              label={`${key}: ${follows.data[0][key] ? "on" : "off"}`}
              run={async () => {
                await write(
                  "official_follows",
                  "update",
                  { [key]: !follows.data[0][key] },
                  { user_id: user },
                );
                await follows.refresh();
              }}
            />
          ))}
      </Card>
      {posts.error && <Text style={ui.error}>{posts.error}</Text>}
      {posts.data
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) ||
            Date.parse(b.published_at) - Date.parse(a.published_at),
        )
        .map((p) => (
          <OfficialPost key={p.id} post={p} user={user} />
        ))}
      <Card>
        <Title>Message WorkSays</Title>
        {messages.data.map((m) => (
          <Text key={m.id}>
            {m.from_staff ? "WorkSays" : "You"}: {m.body}
          </Text>
        ))}
        <Fields
          fields={[{ key: "body", label: "Message", multiline: true }]}
          label="Send to WorkSays"
          onSave={async (v) => {
            await write("official_messages", "insert", {
              ...v,
              user_id: user,
              from_staff: false,
            });
            await messages.refresh();
          }}
        />
      </Card>
    </View>
  );
}
