import React, { useEffect, useState } from "react";
import { View, Text, Platform, Share } from "react-native";
import * as Picker from "expo-image-picker";
import { File } from "expo-file-system";
import { client } from "./client";
import { checked, useRows, write, type Row } from "./data";
import { Action, Card, Fields, Title, ui } from "./native-ui";
import {
  blankPost,
  contentKinds,
  postSchema,
  validateMedia,
} from "../../../src/lib/official";
import { uploadDocument } from "./documents";
import { OfficialPost } from "./Official";
export function Studio({ user }: { user: string }) {
  const [role, setRole] = useState<string | null>(null),
    [loaded, setLoaded] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void checked(client!.rpc("content_role"))
      .then((r) => {
        if (active) {
          setRole(r);
          setLoaded(true);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);
  if (!loaded) return <Text>Checking content permissions…</Text>;
  if (!role)
    return (
      <Card>
        <Title>Content staff access required</Title>
        <Text>
          {error || "Only existing authorized staff can use Content Studio."}
        </Text>
      </Card>
    );
  return <StudioWorkspace user={user} role={role} />;
}
function StudioWorkspace({ user, role }: { user: string; role: string }) {
  const posts = useRows("official_posts"),
    media = useRows("official_media"),
    comments = useRows("official_comments"),
    reports = useRows("official_reports"),
    messages = useRows("official_messages"),
    page = useRows("official_pages");
  const [tab, setTab] = useState("Posts"),
    [editing, setEditing] = useState<Row | null>(null),
    [state, setState] = useState("draft"),
    [stats, setStats] = useState<Row | null>(null),
    [team, setTeam] = useState<Row[]>([]),
    [audit, setAudit] = useState<Row[]>([]);
  const publish = ["publisher", "administrator"].includes(role);
  const refresh = async () => {
    await Promise.all([
      posts.refresh(),
      media.refresh(),
      comments.refresh(),
      reports.refresh(),
      messages.refresh(),
      page.refresh(),
    ]);
  };
  return (
    <View style={{ gap: 16 }}>
      <Title>Content Studio</Title>
      <Text>{role} · server-controlled access</Text>
      <View style={ui.row}>
        {[
          "Posts",
          "Calendar",
          "Media",
          "Moderation",
          "Inbox",
          "Brand",
          ...(role === "administrator" ? ["Team", "Analytics"] : []),
        ].map((t) => (
          <Action
            key={t}
            label={t}
            secondary
            run={() => {
              setTab(t);
              setEditing(null);
            }}
          />
        ))}
      </View>
      <Action label="Refresh Studio" secondary run={refresh} />
      {[
        posts.error,
        media.error,
        comments.error,
        reports.error,
        messages.error,
        page.error,
      ]
        .filter(Boolean)
        .map((e, i) => (
          <Text key={i} style={ui.error}>
            {e}
          </Text>
        ))}
      {tab === "Posts" && (
        <>
          <Action
            label="Create official post"
            run={() => setEditing(blankPost())}
          />
          <View style={ui.row}>
            {["draft", "scheduled", "published", "archived", "deleted"].map(
              (s) => (
                <Action key={s} label={s} secondary run={() => setState(s)} />
              ),
            )}
          </View>
          {editing ? (
            <PostEditor
              key={editing.id || "new"}
              original={editing}
              canPublish={publish}
              saved={async (p) => {
                setEditing(p);
                await posts.refresh();
              }}
              user={user}
              media={media.data}
              refreshMedia={media.refresh}
            />
          ) : (
            posts.data
              .filter((p) => p.state === state)
              .map((p) => (
                <Card key={p.id}>
                  <Title>{p.title || p.kind}</Title>
                  <Text>
                    {p.state} · {p.publish_at ?? p.published_at ?? ""}
                  </Text>
                  <Action
                    label="Edit / preview post"
                    disabled={!publish && p.state !== "draft"}
                    run={() => setEditing(p)}
                  />
                  {publish && (
                    <>
                      <Action
                        label={p.pinned ? "Unpin" : "Pin"}
                        secondary
                        run={async () => {
                          await write(
                            "official_posts",
                            "update",
                            { pinned: !p.pinned },
                            { id: p.id, revision: p.revision },
                          );
                          await posts.refresh();
                        }}
                      />
                      <Action
                        label={p.featured ? "Remove featured" : "Feature"}
                        secondary
                        run={async () => {
                          await write(
                            "official_posts",
                            "update",
                            { featured: !p.featured },
                            { id: p.id, revision: p.revision },
                          );
                          await posts.refresh();
                        }}
                      />
                      {["archived", "deleted"]
                        .filter((s) => s !== p.state)
                        .map((s) => (
                          <Action
                            key={s}
                            label={"Move to " + s}
                            secondary
                            run={async () => {
                              await write(
                                "official_posts",
                                "update",
                                { state: s },
                                { id: p.id, revision: p.revision },
                              );
                              await posts.refresh();
                            }}
                          />
                        ))}
                    </>
                  )}
                </Card>
              ))
          )}
        </>
      )}
      {tab === "Calendar" &&
        posts.data
          .filter((p) => p.state === "scheduled")
          .sort((a, b) =>
            String(a.publish_at).localeCompare(String(b.publish_at)),
          )
          .map((p) => (
            <Card key={p.id}>
              <Title>{p.title || p.kind}</Title>
              <Text>{new Date(p.publish_at).toLocaleString()}</Text>
              <Action
                label="Edit scheduled post"
                disabled={!publish}
                run={() => {
                  setEditing(p);
                  setTab("Posts");
                }}
              />
            </Card>
          ))}
      {tab === "Media" &&
        media.data.map((m) => (
          <Card key={m.id}>
            <Title>{m.name}</Title>
            <Text>
              {m.mime} · {m.bytes} bytes
            </Text>
            <Fields
              label="Save media details"
              fields={[
                {
                  key: "alt",
                  label: "Accessibility description",
                  value: m.alt,
                  optional: true,
                },
                { key: "language", label: "Language code", value: m.language },
                {
                  key: "purpose",
                  label: "Purpose",
                  value: m.purpose,
                  choices: ["attachment", "thumbnail", "subtitles"],
                },
                {
                  key: "position",
                  label: "Display order",
                  value: String(m.position),
                  number: true,
                },
                {
                  key: "post_id",
                  label: "Attach to post ID",
                  value: m.post_id ?? "",
                  optional: true,
                },
              ]}
              onSave={async (v) => {
                await write(
                  "official_media",
                  "update",
                  {
                    ...v,
                    position: Number(v.position),
                    post_id: v.post_id || null,
                  },
                  { id: m.id },
                );
                await media.refresh();
              }}
            />
          </Card>
        ))}
      {tab === "Moderation" &&
        (!publish ? (
          <Text>Publisher access required.</Text>
        ) : (
          <>
            {reports.data.map((r) => (
              <Card key={r.id}>
                <Text>
                  {r.reason} · {r.status}
                </Text>
                {["reviewed", "dismissed"].map((status) => (
                  <Action
                    key={status}
                    label={status}
                    run={async () => {
                      await write(
                        "official_reports",
                        "update",
                        { status },
                        { id: r.id },
                      );
                      await reports.refresh();
                    }}
                  />
                ))}
              </Card>
            ))}
            {comments.data.map((c) => (
              <Card key={c.id}>
                <Text>
                  {c.display_name}: {c.body}
                </Text>
                <Action
                  label={c.hidden ? "Restore comment" : "Hide comment"}
                  run={async () => {
                    await write(
                      "official_comments",
                      "update",
                      { hidden: !c.hidden },
                      { id: c.id },
                    );
                    await comments.refresh();
                  }}
                />
              </Card>
            ))}
          </>
        ))}
      {tab === "Inbox" &&
        messages.data.map((m) => (
          <Card key={m.id}>
            <Text>
              {m.user_id} · {m.from_staff ? "Staff" : "Member"}
            </Text>
            <Text>{m.body}</Text>
            {!m.from_staff && (
              <Fields
                fields={[{ key: "body", label: "Reply", multiline: true }]}
                label="Send staff reply"
                onSave={async (v) => {
                  await write("official_messages", "insert", {
                    ...v,
                    user_id: m.user_id,
                    from_staff: true,
                  });
                  await messages.refresh();
                }}
              />
            )}
          </Card>
        ))}
      {tab === "Brand" &&
        (role !== "administrator" ? (
          <Text>Administrator access required.</Text>
        ) : (
          page.data.map((p) => (
            <Card key={p.username}>
              <Fields
                fields={[
                  "display_name",
                  "tagline",
                  "category",
                  "location",
                  "about",
                ].map((key) => ({
                  key,
                  label: key.replaceAll("_", " "),
                  value: p[key],
                  multiline: key === "about",
                }))}
                label="Save official brand profile"
                onSave={async (v) => {
                  await write("official_pages", "update", v, {
                    username: "worksays",
                  });
                  await page.refresh();
                }}
              />
            </Card>
          ))
        ))}
      {tab === "Team" && role === "administrator" && (
        <>
          <Action
            label="Load team and audit"
            run={async () => {
              setTeam(await checked(client!.rpc("content_team")));
              setAudit(await checked(client!.rpc("content_audit_log")));
            }}
          />
          {team.map((t) => (
            <Card key={t.user_id}>
              <Text>
                {t.display_name} · {t.role}
              </Text>
              <Action
                label="Remove staff access"
                secondary
                run={async () => {
                  await checked(
                    client!.rpc("manage_content_staff", {
                      member_id: t.user_id,
                      new_role: null,
                    }),
                  );
                  setTeam(await checked(client!.rpc("content_team")));
                }}
              />
            </Card>
          ))}
          <Fields
            fields={[
              { key: "member_id", label: "Existing member ID" },
              {
                key: "new_role",
                label: "Content role",
                choices: ["editor", "publisher", "administrator"],
              },
            ]}
            label="Assign staff role"
            onSave={async (v) => {
              await checked(client!.rpc("manage_content_staff", v));
              setTeam(await checked(client!.rpc("content_team")));
            }}
          />
          {audit.map((a) => (
            <Text key={a.id}>
              {a.created_at} · {a.action} · {a.record_id}
            </Text>
          ))}
        </>
      )}
      {tab === "Analytics" && role === "administrator" && (
        <Card>
          <Fields
            fields={[
              { key: "since_date", label: "From YYYY-MM-DD" },
              { key: "until_date", label: "To YYYY-MM-DD" },
            ]}
            label="Load analytics"
            onSave={async (v) =>
              setStats(await checked(client!.rpc("content_analytics", v)))
            }
          />
          {stats && (
            <>
              <Text selectable>{JSON.stringify(stats, null, 2)}</Text>
              <Action
                label="Share analytics report"
                secondary
                run={() =>
                  Share.share({ message: JSON.stringify(stats, null, 2) })
                }
              />
            </>
          )}
        </Card>
      )}
    </View>
  );
}
function PostEditor({
  original,
  canPublish,
  saved,
  user,
  media,
  refreshMedia,
}: {
  original: Row;
  canPublish: boolean;
  saved: (p: Row) => Promise<void>;
  user: string;
  media: Row[];
  refreshMedia: () => Promise<void>;
}) {
  const [post, setPost] = useState(original),
    [preview, setPreview] = useState(false),
    [consent, setConsent] = useState(false);
  const save = async (v: Record<string, string>, next = post.state) => {
    const parsed = postSchema.parse({
      ...post,
      ...v,
      public_access: v.public_access === "yes",
      tags: v.tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      skills: v.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      poll_options: v.poll_options.split("\n").filter(Boolean),
      poll_ends_at: v.poll_ends_at || null,
    });
    const result = post.id
      ? await write(
          "official_posts",
          "update",
          {
            ...parsed,
            state: next,
            publish_at: v.publish_at || post.publish_at,
          },
          { id: post.id, revision: post.revision },
        )
      : await write("official_posts", "insert", { ...parsed, state: "draft" });
    setPost(result[0]);
    await saved(result[0]);
  };
  return (
    <Card>
      <Title>{post.id ? "Edit official post" : "New draft"}</Title>
      <Fields
        key={post.id + "-" + post.revision}
        label="Save official draft / changes"
        fields={[
          {
            key: "kind",
            label: "Content format",
            value: post.kind,
            choices: [...contentKinds],
          },
          { key: "title", label: "Title", value: post.title, optional: true },
          {
            key: "body",
            label: "Caption / article",
            value: post.body,
            optional: true,
            multiline: true,
          },
          { key: "language", label: "Language code", value: post.language },
          {
            key: "tags",
            label: "Hashtags comma separated",
            value: post.tags.join(","),
            optional: true,
          },
          {
            key: "skills",
            label: "Trades comma separated",
            value: post.skills.join(","),
            optional: true,
          },
          {
            key: "city",
            label: "Area relevance",
            value: post.city,
            optional: true,
          },
          {
            key: "campaign",
            label: "Campaign",
            value: post.campaign,
            optional: true,
          },
          {
            key: "link_url",
            label: "Related HTTPS link",
            value: post.link_url,
            optional: true,
          },
          {
            key: "cta",
            label: "Call to action",
            value: post.cta,
            choices: ["none", "worker", "employer", "customer"],
          },
          {
            key: "public_access",
            label: "Public access without login",
            value: post.public_access ? "yes" : "no",
            choices: ["yes", "no"],
          },
          {
            key: "poll_options",
            label: "Poll options one per line",
            value: post.poll_options.join("\n"),
            optional: true,
            multiline: true,
          },
          {
            key: "poll_ends_at",
            label: "Poll end ISO date/time",
            value: post.poll_ends_at ?? "",
            optional: true,
          },
        ]}
        onSave={(v) => save(v)}
      />
      <Action secondary label="Preview post" run={() => setPreview(!preview)} />
      {preview && <OfficialPost post={post} user={user} />}
      {post.id && (
        <>
          <Action
            secondary
            label={
              consent
                ? "Media permission confirmed"
                : "Confirm I have permission to publish this media"
            }
            run={() => setConsent(!consent)}
          />
          <Action
            label="Upload official photo / video"
            disabled={!consent}
            run={async () => {
              const r = await Picker.launchImageLibraryAsync({
                mediaTypes: ["images", "videos"],
              });
              if (r.canceled) return;
              const a = r.assets[0],
                mime = a.mimeType ?? "image/jpeg";
              const bytes =
                Platform.OS === "web"
                  ? await (await fetch(a.uri)).arrayBuffer()
                  : await new File(a.uri).arrayBuffer();
              validateMedia(new Uint8Array(bytes), mime);
              const path = `${user}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
              await checked(
                client!.storage
                  .from("worksays-official")
                  .upload(path, bytes, { contentType: mime }),
              );
              await write("official_media", "insert", {
                post_id: post.id,
                path,
                name: a.fileName ?? "WorkSays media",
                mime,
                bytes: bytes.byteLength,
              });
              await refreshMedia();
            }}
          />
          <Action
            label="Upload WebVTT subtitles"
            disabled={!consent}
            secondary
            run={async () => {
              const r = await uploadDocument(user, true);
              if (r) {
                await write("official_media", "insert", {
                  ...r,
                  post_id: post.id,
                  purpose: "subtitles",
                });
                await refreshMedia();
              }
            }}
          />
          {media
            .filter((m) => m.post_id === post.id)
            .map((m) => (
              <Text key={m.id}>Attached: {m.name}</Text>
            ))}
          <Fields
            fields={[
              { key: "language", label: "Translation language code" },
              { key: "title", label: "Translated title", optional: true },
              { key: "body", label: "Reviewed translation", multiline: true },
            ]}
            label="Save reviewed translation"
            onSave={async (v) => {
              const translations = {
                ...post.translations,
                [v.language]: { title: v.title, body: v.body },
              };
              postSchema.parse({ ...post, translations });
              const r = await write(
                "official_posts",
                "update",
                { translations },
                { id: post.id, revision: post.revision },
              );
              setPost(r[0]);
              await saved(r[0]);
            }}
          />
          {canPublish && (
            <>
              <Action
                label="Publish now"
                run={async () => {
                  const r = await write(
                    "official_posts",
                    "update",
                    { state: "published" },
                    { id: post.id, revision: post.revision },
                  );
                  setPost(r[0]);
                  await saved(r[0]);
                }}
              />
              <Fields
                fields={[
                  {
                    key: "publish_at",
                    label: "Schedule ISO date/time with timezone",
                  },
                ]}
                label="Schedule post"
                onSave={async (v) => {
                  if (
                    !Number.isFinite(Date.parse(v.publish_at)) ||
                    Date.parse(v.publish_at) <= Date.now()
                  )
                    throw new Error("Choose a future date/time.");
                  const r = await write(
                    "official_posts",
                    "update",
                    {
                      state: "scheduled",
                      publish_at: new Date(v.publish_at).toISOString(),
                    },
                    { id: post.id, revision: post.revision },
                  );
                  setPost(r[0]);
                  await saved(r[0]);
                }}
              />
            </>
          )}
        </>
      )}
    </Card>
  );
}
