import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { client } from "./client";
import { checked, type Row } from "./data";
import { Card, Title, Fields, Action, ui } from "./native-ui";
import { StoredMedia } from "./Community";
export function Explore({ login }: { login: () => void }) {
  const [posts, setPosts] = useState<Row[]>([]),
    [term, setTerm] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void checked(
      client!.rpc("explore_work", { page_offset: 0, search_text: term }),
    )
      .then((r) => {
        if (active) setPosts(r);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [term]);
  return (
    <View style={{ gap: 16 }}>
      <Title>Explore WorkSays</Title>
      <Text>Only work explicitly shared with everyone appears here.</Text>
      <Action label="Sign in to post or connect" run={login} />
      <Fields
        fields={[
          { key: "search", label: "Search public work", optional: true },
        ]}
        label="Search"
        onSave={async (v) => setTerm(v.search)}
      />
      {error && <Text style={ui.error}>{error}</Text>}
      {posts.map((p) => (
        <Card key={p.id}>
          <Title>{p.display_name}</Title>
          <Text>{p.headline}</Text>
          <Text style={ui.body}>{p.body}</Text>
          {p.media_path && (
            <StoredMedia
              bucket="worksays-posts"
              path={p.media_path}
              mime={p.media_type}
            />
          )}
          <Text>
            {p.likes} likes · {p.comments} comments
          </Text>
        </Card>
      ))}
    </View>
  );
}
