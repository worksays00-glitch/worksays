import React, { useEffect, useState } from "react";
import { View, Text, Image, Share, Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { File } from "expo-file-system";
import { client } from "./client";
import { Card, Title, Action, Fields, ui } from "./native-ui";
import { checked, useRows, write, type Row } from "./data";
import { Clip } from "./Media";
import { validateWorkMedia } from "../../../packages/core/phase1";
export async function uploadImage(
  bucket: string,
  user: string,
  max = 10 * 1024 * 1024,
) {
  const picked = await Picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8,
  });
  if (picked.canceled) return null;
  const a = picked.assets[0],
    bytes =
      Platform.OS === "web"
        ? await (await fetch(a.uri)).arrayBuffer()
        : await new File(a.uri).arrayBuffer();
  if (bytes.byteLength > max) throw new Error("File is too large.");
  const mime = a.mimeType ?? "image/jpeg";
  validateWorkMedia(new Uint8Array(bytes).slice(0, 64), mime, bytes.byteLength);
  const path = `${user}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await checked(
    client!.storage.from(bucket).upload(path, bytes, { contentType: mime }),
  );
  return { path, mime, bytes: bytes.byteLength, name: a.fileName ?? "Image" };
}
export function StoredMedia({
  bucket,
  path,
  mime = "image/jpeg",
  alt = "Work image",
}: {
  bucket: string;
  path: string;
  mime?: string;
  alt?: string;
}) {
  const [media, setMedia] = useState({ key: "", url: "", error: "" }),
    key = bucket + "/" + path;
  useEffect(() => {
    let active = true;
    void checked(client!.storage.from(bucket).createSignedUrl(path, 300))
      .then((r) => {
        if (active)
          setMedia({ key: bucket + "/" + path, url: r.signedUrl, error: "" });
      })
      .catch((e) => {
        if (active)
          setMedia({ key: bucket + "/" + path, url: "", error: e.message });
      });
    return () => {
      active = false;
    };
  }, [bucket, path]);
  const current = media.key === key ? media : { url: "", error: "" };
  return current.error ? (
    <Text style={ui.error}>{current.error}</Text>
  ) : !current.url ? (
    <Text>Loading media…</Text>
  ) : mime.startsWith("video/") ? (
    <Clip uri={current.url} />
  ) : (
    <Image
      accessibilityLabel={alt}
      source={{ uri: current.url }}
      style={{ width: "100%", height: 220 }}
      resizeMode="contain"
    />
  );
}

export function PostActions({
  post,
  user,
  changed,
}: {
  post: Row;
  user: string;
  changed?: () => Promise<unknown>;
}) {
  const reactions = useRows("reactions", { post_id: post.id }),
    comments = useRows("comments", { post_id: post.id }),
    saved = useRows("saved_posts", { post_id: post.id, user_id: user });
  const [show, setShow] = useState(false),
    [report, setReport] = useState(false),
    [removed, setRemoved] = useState(false);
  if (removed) return <Text>Post deleted. Refresh the feed.</Text>;
  return (
    <View style={{ gap: 10 }}>
      <Text>
        {reactions.data.length} likes · {comments.data.length} comments
      </Text>
      <View style={ui.row}>
        <Action
          label={
            reactions.data.some((r) => r.user_id === user) ? "Unlike" : "Like"
          }
          secondary
          run={async () => {
            await write(
              "reactions",
              reactions.data.some((r) => r.user_id === user)
                ? "delete"
                : "insert",
              { post_id: post.id, user_id: user },
              { post_id: post.id, user_id: user },
            );
            await reactions.refresh();
          }}
        />
        <Action label="Comments" secondary run={() => setShow(!show)} />
        <Action
          label={saved.data.length ? "Unsave" : "Save"}
          secondary
          run={async () => {
            await write(
              "saved_posts",
              saved.data.length ? "delete" : "insert",
              { post_id: post.id, user_id: user },
              { post_id: post.id, user_id: user },
            );
            await saved.refresh();
            await changed?.();
          }}
        />
        <Action
          label="Share"
          secondary
          run={() =>
            Share.share({
              message: `${process.env.EXPO_PUBLIC_WEB_URL}/?post=${post.id}`,
            })
          }
        />
      </View>
      {show && (
        <>
          <Fields
            fields={[{ key: "body", label: "Comment", multiline: true }]}
            label="Send comment"
            onSave={async (v) => {
              await write("comments", "insert", {
                ...v,
                post_id: post.id,
                author_id: user,
              });
              await comments.refresh();
            }}
          />
          {comments.data.map((c) => (
            <Card key={c.id}>
              <Text>{c.body}</Text>
              {c.author_id === user && (
                <Action
                  secondary
                  label="Delete comment"
                  run={async () => {
                    await write("comments", "delete", {}, { id: c.id });
                    await comments.refresh();
                  }}
                />
              )}
            </Card>
          ))}
        </>
      )}
      <Action secondary label="Report post" run={() => setReport(!report)} />
      {report && (
        <Fields
          fields={[{ key: "reason", label: "Report reason", multiline: true }]}
          label="Submit report"
          onSave={async (v) => {
            await write("reports", "insert", {
              ...v,
              reporter_id: user,
              target_type: "post",
              target_id: post.id,
            });
            setReport(false);
          }}
        />
      )}
      {post.author_id === user && (
        <Action
          secondary
          label="Delete my post"
          run={async () => {
            await write("posts", "delete", {}, { id: post.id });
            setRemoved(true);
            await changed?.();
          }}
        />
      )}
      {[reactions.error, comments.error, saved.error]
        .filter(Boolean)
        .map((e, i) => (
          <Text key={i} style={ui.error}>
            {e}
          </Text>
        ))}
    </View>
  );
}
export function Portfolio({ id, user }: { id: string; user: string }) {
  const list = useRows("portfolios", { user_id: id });
  const [image, setImage] = useState<string | null>(null);
  return (
    <View style={{ gap: 12 }}>
      <Title>Portfolio</Title>
      {list.error && <Text style={ui.error}>{list.error}</Text>}
      {list.data.map((p) => (
        <Card key={p.id}>
          <Title>{p.title}</Title>
          <Text>{p.description}</Text>
          {p.image_path && (
            <StoredMedia bucket="worksays-portfolios" path={p.image_path} />
          )}
        </Card>
      ))}
      {id === user && (
        <Card>
          <Action
            label="Choose portfolio image"
            secondary
            run={async () => {
              const r = await uploadImage("worksays-portfolios", user);
              if (r) setImage(r.path);
            }}
          />
          {image && <Text>Image selected</Text>}
          <Fields
            fields={[
              { key: "title", label: "Project title" },
              {
                key: "description",
                label: "Project description",
                optional: true,
                multiline: true,
              },
            ]}
            label="Add portfolio project"
            onSave={async (v) => {
              await write("portfolios", "insert", {
                ...v,
                user_id: user,
                image_path: image,
              });
              setImage(null);
              await list.refresh();
            }}
          />
        </Card>
      )}
    </View>
  );
}
export function Network({
  user,
  people,
  openProfile,
}: {
  user: string;
  people: Row[];
  openProfile: (id: string) => void;
}) {
  const list = useRows("connections");
  return (
    <View style={{ gap: 12 }}>
      <Title>Your network</Title>
      {list.error && <Text style={ui.error}>{list.error}</Text>}
      <Action label="Refresh connections" secondary run={list.refresh} />
      {list.data.map((c) => {
        const other = c.requester === user ? c.recipient : c.requester;
        return (
          <Card key={c.id}>
            <Title>
              {people.find((p) => p.id === other)?.display_name ??
                "WorkSays member"}
            </Title>
            <Text>{c.status}</Text>
            <Action
              label="View profile"
              secondary
              run={() => openProfile(other)}
            />
            {c.recipient === user &&
              c.status === "pending" &&
              ["accepted", "rejected"].map((status) => (
                <Action
                  key={status}
                  label={
                    status === "accepted" ? "Accept request" : "Decline request"
                  }
                  run={async () => {
                    await write(
                      "connections",
                      "update",
                      { status },
                      { id: c.id },
                    );
                    await list.refresh();
                  }}
                />
              ))}
            <Action
              label={
                c.status === "accepted"
                  ? "Remove connection"
                  : "Cancel / remove request"
              }
              secondary
              run={async () => {
                await write("connections", "delete", {}, { id: c.id });
                await list.refresh();
              }}
            />
          </Card>
        );
      })}
    </View>
  );
}
