import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  AppState,
  Platform,
  Linking,
  Share,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Picker from "expo-image-picker";
import { File } from "expo-file-system";
import { client, configured } from "./client";
import { Inbox } from "./Inbox";
import { Business } from "./Business";
import { AccountTools } from "./AccountTools";
import { Official, OfficialFeed } from "./Official";
import { Studio } from "./Studio";
import { useRows } from "./data";
import { Explore } from "./Explore";
import {
  PostActions,
  Portfolio,
  Network,
  uploadImage,
  StoredMedia,
} from "./Community";
import { Action, Card, Fields } from "./native-ui";
import { router, useLocalSearchParams } from "expo-router";
import { Clip, WorkMedia } from "./Media";
import { demoPeople, type Person, type Work, type Connection } from "./models";
import {
  trades,
  profileValues,
  workValues,
  rateLabel,
  validateWorkMedia,
  type JoinRole,
} from "../../../packages/core/phase1";

function Button({
  label,
  onPress,
  disabled = false,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.outline,
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: "#00549c" }]}>
        {label}
      </Text>
    </Pressable>
  );
}
function Input({
  label,
  value,
  onChange,
  secure = false,
  number = false,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  secure?: boolean;
  number?: boolean;
  placeholder?: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        style={styles.input}
        secureTextEntry={secure}
        autoCapitalize={secure || label === "Email" ? "none" : "sentences"}
        keyboardType={
          number ? "numeric" : label === "Email" ? "email-address" : "default"
        }
        placeholder={placeholder}
        maxLength={secure ? 128 : label === "Caption (optional)" ? 5000 : 160}
      />
    </View>
  );
}
export default function WorkSaysApp() {
  const [user, setUser] = useState<string | null>(null),
    [demo, setDemo] = useState(false),
    [loading, setLoading] = useState(configured),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const { view } = useLocalSearchParams<{ view?: string }>();
  const screen = [
    "work",
    "find",
    "post",
    "profile",
    "detail",
    "inbox",
    "network",
    "more",
    "jobs",
    "business",
    "services",
    "bookings",
    "settings",
    "support",
    "verification",
    "admin",
    "studio",
    "official",
    "notifications",
    "saved",
  ].includes(view ?? "")
    ? view!
    : "work";
  const setScreen = (next: string) => router.setParams({ view: next });
  const [guest, setGuest] = useState(false),
    [editingProfile, setEditingProfile] = useState(false);
  const [employerKind, setEmployerKind] = useState<
      "contractor" | "company" | null
    >(null),
    [contentRole, setContentRole] = useState<string | null>(null),
    [isAdmin, setIsAdmin] = useState(false);
  const [signup, setSignup] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [messagePeer, setMessagePeer] = useState<string | undefined>();
  const [people, setPeople] = useState<Person[]>([]),
    [posts, setPosts] = useState<Work[]>([]),
    [connections, setConnections] = useState<Connection[]>([]),
    [selected, setSelected] = useState<Person | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false),
    [role, setRole] = useState<JoinRole | null>(null),
    [name, setName] = useState(""),
    [area, setArea] = useState(""),
    [skills, setSkills] = useState<string[]>([]),
    [other, setOther] = useState(""),
    [years, setYears] = useState(""),
    [rate, setRate] = useState(""),
    [unit, setUnit] = useState<"day" | "job">("day"),
    [available, setAvailable] = useState(true),
    [optional, setOptional] = useState(false);
  const [trade, setTrade] = useState(""),
    [caption, setCaption] = useState(""),
    [visibility, setVisibility] = useState("public"),
    [asset, setAsset] = useState<Picker.ImagePickerAsset | null>(null),
    [search, setSearch] = useState(""),
    [searchArea, setSearchArea] = useState("");
  const generation = useRef(0),
    activeUser = useRef<string | null>(null);
  const savedPosts = useRows(
    "saved_posts",
    user
      ? { user_id: user }
      : { user_id: "00000000-0000-0000-0000-000000000000" },
  );
  const me = people.find((p) => p.id === user);
  async function task(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not complete this action. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  function openProfile(id: string) {
    void task(async () => {
      let person = people.find((p) => p.id === id);
      if (!person && client && !demo) {
        const result = await client
          .from("profiles")
          .select("*")
          .eq("id", id)
          .single();
        if (result.error) throw result.error;
        person = result.data;
      }
      if (!person) throw new Error("This profile is not available.");
      setSelected(person);
      setScreen("detail");
    });
  }
  const refresh = useCallback(async () => {
    if (!client || demo) return;
    const request = ++generation.current;
    const auth = await client.auth.getUser();
    if (request !== generation.current) return;
    if (auth.error || !auth.data.user) {
      setUser(null);
      setPeople([]);
      setPosts([]);
      setConnections([]);
      setLoading(false);
      return;
    }
    const id = auth.data.user.id;
    if (activeUser.current !== id) {
      setPeople([]);
      setPosts([]);
      setConnections([]);
      setSelected(null);
      activeUser.current = id;
    }
    setUser(id);
    setNeedsSetup(auth.data.user.user_metadata?.onboarding_required === true);
    const [p, w, c, own] = await Promise.all([
      client.from("profiles").select("*").limit(100),
      client
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      client.from("connections").select("*").limit(100),
      client.from("profiles").select("*").eq("id", id).single(),
    ]);
    if (request !== generation.current) return;
    for (const r of [p, w, c, own])
      if (r.error) throw new Error(r.error.message);
    const [cr, ar] = await Promise.all([
      client.rpc("content_role"),
      client.rpc("admin_status"),
    ]);
    if (request !== generation.current) return;
    setContentRole(cr.error ? null : cr.data);
    setIsAdmin(!ar.error && ar.data === true);
    setPeople([own.data, ...(p.data ?? []).filter((v) => v.id !== id)]);
    setPosts(w.data ?? []);
    setConnections(c.data ?? []);
    setLoading(false);
  }, [demo]);
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        generation.current++;
        activeUser.current = null;
        setUser(null);
        setPeople([]);
        setPosts([]);
        setConnections([]);
        setSelected(null);
        setPassword("");
        setEditingProfile(false);
      } else
        setTimeout(
          () =>
            void refresh().catch((e) => {
              setError(e.message);
              setLoading(false);
            }),
          0,
        );
    });
    const app = AppState.addEventListener("change", (s) => {
      if (s === "active") client!.auth.startAutoRefresh();
      else client!.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      app.remove();
    };
  }, [refresh]);
  useEffect(() => {
    if (!client || !user || demo) return;
    const channel = client
      .channel("mobile-connections")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "connections" },
        () => void refresh().catch((e) => setError(e.message)),
      )
      .subscribe();
    return () => {
      void client!.removeChannel(channel);
    };
  }, [user, demo, refresh]);
  function edit() {
    if (!me) {
      setError("Profile is still loading. Refresh and try again.");
      return;
    }
    setEditingProfile(true);
    setEmployerKind(null);
    setRole(me.account_type === "employer" ? "employer" : "worker");
    setName(me.display_name);
    setArea(me.city);
    setSkills(me.skills);
    setYears(me.experience_years?.toString() ?? "");
    setRate(me.rate_amount?.toString() ?? "");
    setUnit(me.rate_unit ?? "day");
    setAvailable(me.available);
    setNeedsSetup(true);
  }
  async function pick(camera: boolean) {
    if (camera) {
      const permission = await Picker.requestCameraPermissionsAsync();
      if (!permission.granted)
        throw new Error(
          "Camera permission is needed to record. You can choose a video instead.",
        );
    }
    const options: Picker.ImagePickerOptions = {
      mediaTypes: camera ? ["videos"] : ["images", "videos"],
      videoMaxDuration: 60,
      quality: 0.8,
      allowsEditing: false,
    };
    const r = camera
      ? await Picker.launchCameraAsync(options)
      : await Picker.launchImageLibraryAsync(options);
    if (!r.canceled) {
      const a = r.assets[0];
      if ((a.fileSize ?? 0) > 50 * 1024 * 1024)
        throw new Error("Choose a file smaller than 50 MB.");
      setAsset(a);
    }
  }
  async function connect(person: Person) {
    if (person.id === user) return;
    if (demo) {
      setConnections((v) => [
        ...v,
        {
          id: "demo-" + Date.now(),
          requester: user!,
          recipient: person.id,
          status: "pending",
        },
      ]);
      return;
    }
    const r = await client!
      .from("connections")
      .insert({ requester: user, recipient: person.id, status: "pending" });
    if (r.error) throw r.error;
    await refresh();
  }
  function card(person: Person) {
    const connected = connections.find(
      (c) =>
        [c.requester, c.recipient].includes(user!) &&
        [c.requester, c.recipient].includes(person.id),
    );
    return (
      <View style={styles.card} key={person.id}>
        {person.avatar_path && !demo && (
          <StoredMedia
            bucket="worksays-avatars"
            path={person.avatar_path}
            alt={person.display_name}
          />
        )}
        <Text style={styles.title}>{person.display_name}</Text>
        <Text style={styles.trade}>
          {person.headline || person.skills.join(" · ")}
        </Text>
        <Text>{person.city}</Text>
        <Text>
          {person.experience_years != null
            ? `${person.experience_years} years experience · `
            : ""}
          {person.available ? "Available for work" : "Currently unavailable"}
        </Text>
        {!!rateLabel(person) && <Text>{rateLabel(person)}</Text>}
        <Button
          label="See profile and work"
          secondary
          onPress={() => {
            setSelected(person);
            setScreen("detail");
          }}
        />
        {person.id !== user && (
          <Button
            label={
              connected
                ? connected.status === "accepted"
                  ? "Connected"
                  : "Request pending"
                : "Connect"
            }
            disabled={busy || !!connected}
            onPress={() => void task(() => connect(person))}
          />
        )}
        {person.id !== user && !demo && (
          <Button
            label="Message"
            secondary
            onPress={() => {
              setMessagePeer(person.id);
              setScreen("inbox");
            }}
          />
        )}
      </View>
    );
  }
  const body =
    guest && !user ? (
      <Explore login={() => setGuest(false)} />
    ) : loading ? (
      <ActivityIndicator accessibilityLabel="Loading WorkSays" />
    ) : !user ? (
      <View style={styles.card}>
        <Text style={styles.h1}>
          {signup ? "Join WorkSays" : "Welcome to WorkSays"}
        </Text>
        <Text>Show your work. Find nearby workers. Connect.</Text>
        {!configured && (
          <Text>
            Test build: no backend configured. Demo is fictional and stays on
            this device.
          </Text>
        )}
        {configured && (
          <>
            <Input label="Email" value={email} onChange={setEmail} />
            <Input
              label="Password"
              value={password}
              onChange={setPassword}
              secure
            />
            <Text>Use at least 12 characters.</Text>
            <Button
              label={signup ? "Create account" : "Sign in"}
              disabled={busy}
              onPress={() =>
                void task(async () => {
                  if (password.length < 12)
                    throw new Error("Use at least 12 characters.");
                  const result = signup
                    ? await client!.auth.signUp({
                        email: email.trim(),
                        password,
                        options: {
                          data: { onboarding_required: true },
                          emailRedirectTo: `${process.env.EXPO_PUBLIC_WEB_URL || "https://worksays.vercel.app"}/auth/callback?next=/onboarding`,
                        },
                      })
                    : await client!.auth.signInWithPassword({
                        email: email.trim(),
                        password,
                      });
                  if (result.error) throw result.error;
                  setPassword("");
                  if (signup && !result.data.session)
                    setNotice(
                      "Confirm your email, then sign in here with the same account.",
                    );
                  else await refresh();
                })
              }
            />
            <Button
              secondary
              label={
                signup
                  ? "Already a member? Sign in"
                  : "New here? Create account"
              }
              onPress={() => setSignup(!signup)}
            />
            <Button
              secondary
              label="Forgot password"
              onPress={() =>
                void Linking.openURL(
                  `${process.env.EXPO_PUBLIC_WEB_URL || "https://worksays.vercel.app"}/reset-password`,
                )
              }
            />
          </>
        )}
        {configured && (
          <Button
            label="Explore without login"
            secondary
            onPress={() => setGuest(true)}
          />
        )}
        <Button
          label="Try fictional demo"
          secondary
          onPress={() => {
            setDemo(true);
            setPeople(demoPeople);
            setUser("demo-worker");
            setScreen("work");
            setNeedsSetup(true);
            setRole(null);
            setError("");
          }}
        />
      </View>
    ) : needsSetup || editingProfile ? (
      <View style={styles.card}>
        <Text style={styles.h1}>Tell us about your work</Text>
        <Text>Choose your role. No degree, résumé or certificates needed.</Text>
        {editingProfile && me?.account_type === "customer" && (
          <Text>
            Your existing customer account and bookings will be preserved.
          </Text>
        )}
        <Text style={styles.trade}>How will you use WorkSays?</Text>
        <Button
          secondary={role !== "worker"}
          label="Skilled Worker"
          onPress={() => {
            setRole("worker");
            setEmployerKind(null);
          }}
        />
        <Text>Show your skills and the work you do.</Text>
        <Button
          secondary={employerKind !== "contractor"}
          label="Contractor"
          onPress={() => {
            setRole("employer");
            setEmployerKind("contractor");
          }}
        />
        <Text>Find tradespeople for your crew.</Text>
        <Button
          secondary={employerKind !== "company"}
          label="Company"
          onPress={() => {
            setRole("employer");
            setEmployerKind("company");
          }}
        />
        <Text>Build your team and manage opportunities.</Text>
        {role && (
          <>
            <Input
              label={role === "worker" ? "Your name" : "Company / crew name"}
              value={name}
              onChange={setName}
            />
            <Input
              label="Area / city"
              value={area}
              onChange={setArea}
              placeholder="Area only, not your full address"
            />
            <Text style={styles.label}>
              {role === "worker" ? "Your trade" : "Trades you hire for"}
            </Text>
            <View style={styles.chips}>
              {trades.map((t) => (
                <Pressable
                  key={t}
                  accessibilityRole="button"
                  accessibilityLabel={t}
                  accessibilityState={{ selected: skills.includes(t) }}
                  style={[
                    styles.chip,
                    skills.includes(t) && styles.chipSelected,
                  ]}
                  onPress={() =>
                    setSkills(
                      skills.includes(t)
                        ? skills.filter((s) => s !== t)
                        : [...skills, t],
                    )
                  }
                >
                  <Text>{t}</Text>
                </Pressable>
              ))}
            </View>
            <Input
              label="Other trade (optional)"
              value={other}
              onChange={setOther}
            />
            <Button
              secondary
              label="Optional experience and rate"
              onPress={() => setOptional(!optional)}
            />
            {optional && (
              <>
                <Input
                  label="Years of experience"
                  value={years}
                  onChange={setYears}
                  number
                />
                <Button
                  secondary
                  label={
                    available
                      ? "Available for work: yes"
                      : "Available for work: no"
                  }
                  onPress={() => setAvailable(!available)}
                />
                <Input
                  label="Rate in rupees (self-reported)"
                  value={rate}
                  onChange={setRate}
                  number
                />
                <Button
                  secondary
                  label={unit === "day" ? "Per day" : "Per job"}
                  onPress={() => setUnit(unit === "day" ? "job" : "day")}
                />
              </>
            )}
            <Button
              label="Save and continue"
              disabled={busy}
              onPress={() =>
                void task(async () => {
                  const values = {
                    ...profileValues({
                      role,
                      name,
                      area,
                      trades: [...skills, ...other.split(",")],
                      experience: years,
                      rate,
                      unit,
                      available,
                    }),
                    ...(editingProfile && me?.account_type === "customer"
                      ? { account_type: "customer" as const }
                      : {}),
                  };
                  if (demo)
                    setPeople((v) =>
                      v.map((p) => (p.id === user ? { ...p, ...values } : p)),
                    );
                  else {
                    const r = await client!
                      .from("profiles")
                      .update(values)
                      .eq("id", user!)
                      .select()
                      .single();
                    if (r.error) throw r.error;
                    const a = await client!.auth.updateUser({
                      data: {
                        onboarding_required: false,
                        ...(employerKind
                          ? { employer_kind: employerKind }
                          : {}),
                      },
                    });
                    if (a.error) throw a.error;
                    await refresh();
                  }
                  setNeedsSetup(false);
                  setEditingProfile(false);
                  setTrade(values.skills[0]);
                  setScreen(role === "worker" ? "post" : "find");
                })
              }
            />
          </>
        )}
      </View>
    ) : screen === "post" ? (
      <View style={styles.card}>
        <Text style={styles.h1}>Show your work</Text>
        <Text>Share a photo, short video or text update.</Text>
        <Button
          label="Record work video"
          onPress={() => void task(() => pick(true))}
        />
        <Button
          label="Choose photo or video"
          secondary
          onPress={() => void task(() => pick(false))}
        />
        {asset && (
          <>
            <Text>{asset.fileName || "Selected work"}</Text>
            {asset.type === "video" ? (
              <Clip uri={asset.uri} />
            ) : (
              <Image
                source={{ uri: asset.uri }}
                style={{ width: "100%", height: 220 }}
                resizeMode="contain"
              />
            )}
            <Button
              label="Remove attachment"
              secondary
              onPress={() => setAsset(null)}
            />
          </>
        )}
        <Input label="Trade" value={trade} onChange={setTrade} />
        <Input
          label="Caption (optional)"
          value={caption}
          onChange={setCaption}
        />
        <Button
          secondary
          label={
            "Who can see this: " +
            (visibility === "public"
              ? "members"
              : visibility === "everyone"
                ? "everyone including visitors"
                : "connections only")
          }
          onPress={() =>
            setVisibility(
              visibility === "public"
                ? "connections"
                : visibility === "connections"
                  ? "everyone"
                  : "public",
            )
          }
        />
        <Button
          label="Post work"
          disabled={busy || (!asset && !caption.trim())}
          onPress={() =>
            void task(async () => {
              const values = workValues(caption, trade, visibility);
              if (demo)
                throw new Error(
                  "Demo does not upload files. Use an approved test account to publish.",
                );
              if (!asset) {
                const result = await client!
                  .from("posts")
                  .insert({ ...values, author_id: user });
                if (result.error) throw result.error;
                setCaption("");
                await refresh();
                setScreen("work");
                setNotice("Your work was posted.");
                return;
              }
              const bytes =
                Platform.OS === "web"
                  ? await (await fetch(asset.uri)).arrayBuffer()
                  : await new File(asset.uri).arrayBuffer();
              const type =
                asset.mimeType ||
                (asset.type === "video" ? "video/mp4" : "image/jpeg");
              validateWorkMedia(
                new Uint8Array(bytes).slice(0, 64),
                type,
                bytes.byteLength,
              );
              const path = `${user}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
              const upload = await client!.storage
                .from("worksays-posts")
                .upload(path, bytes, { contentType: type });
              if (upload.error) throw upload.error;
              const r = await client!.from("posts").insert({
                ...values,
                author_id: user,
                media_path: path,
                media_type: type,
              });
              if (r.error) {
                await client!.storage.from("worksays-posts").remove([path]);
                throw r.error;
              }
              setAsset(null);
              setCaption("");
              await refresh();
              setScreen("work");
              setNotice("Your work was posted.");
            })
          }
        />
      </View>
    ) : ["jobs", "business", "services", "bookings"].includes(screen) &&
      !demo ? (
      <Business
        screen={screen}
        user={user!}
        me={me ?? { id: user }}
        openProfile={openProfile}
      />
    ) : [
        "settings",
        "support",
        "verification",
        "admin",
        "notifications",
      ].includes(screen) && !demo ? (
      <AccountTools
        screen={screen}
        user={user!}
        me={me ?? { id: user }}
        navigate={setScreen}
      />
    ) : screen === "official" && !demo ? (
      <Official user={user!} />
    ) : screen === "studio" && !demo ? (
      <Studio user={user!} />
    ) : screen === "network" && !demo ? (
      <Network user={user!} people={people} openProfile={openProfile} />
    ) : screen === "more" ? (
      <View style={{ gap: 12 }}>
        <Text style={styles.h1}>More from WorkSays</Text>
        {[
          "profile",
          "saved",
          "jobs",
          "services",
          "bookings",
          "settings",
          "support",
          "verification",
          "official",
          ...(me?.account_type === "employer" ? ["business"] : []),
          ...(contentRole ? ["studio"] : []),
          ...(isAdmin ? ["admin"] : []),
        ].map((v) => (
          <Button
            key={v}
            label={
              v === "studio"
                ? "Content Studio"
                : v === "official"
                  ? "Official WorkSays"
                  : v[0].toUpperCase() + v.slice(1)
            }
            secondary
            onPress={() => setScreen(v)}
          />
        ))}
      </View>
    ) : screen === "find" ? (
      <View style={{ gap: 12 }}>
        <Text style={styles.h1}>Find nearby workers</Text>
        <Input label="Search trade" value={search} onChange={setSearch} />
        <Input
          label="Search area"
          value={searchArea}
          onChange={setSearchArea}
        />
        <Text>Area-based search. We do not request precise location.</Text>
        {people
          .filter(
            (p) =>
              p.account_type === "worker" &&
              p.id !== user &&
              `${p.skills.join(" ")} ${p.headline}`
                .toLowerCase()
                .includes(search.toLowerCase()) &&
              p.city.toLowerCase().includes(searchArea.toLowerCase()),
          )
          .map(card)}
      </View>
    ) : screen === "detail" && selected ? (
      <View style={{ gap: 12 }}>
        <Button
          label="Back to workers"
          secondary
          onPress={() => setScreen("find")}
        />
        {card(people.find((p) => p.id === selected.id) || selected)}
        {!demo && <Portfolio id={selected.id} user={user!} />}
        <Text style={styles.title}>Recent work</Text>
        {posts
          .filter((p) => p.author_id === selected.id)
          .map((p) => (
            <View key={p.id} style={styles.card}>
              <WorkMedia post={p} />
              <Text>{p.trade_tag}</Text>
              <Text>{p.body}</Text>
              {!demo && (
                <PostActions
                  post={p}
                  user={user!}
                  changed={async () => {
                    await savedPosts.refresh();
                    await refresh();
                  }}
                />
              )}
            </View>
          ))}
      </View>
    ) : screen === "inbox" && !demo ? (
      <Inbox
        key={`${user}-${messagePeer ?? ""}`}
        userId={user!}
        peerId={messagePeer}
      />
    ) : screen === "profile" ? (
      <View style={{ gap: 12 }}>
        {me && card(me)}
        {!demo && (
          <>
            <Action
              label="Share my profile"
              secondary
              run={() =>
                Share.share({
                  message: `${process.env.EXPO_PUBLIC_WEB_URL}/profile/${user}`,
                })
              }
            />
            <Action
              label="Change profile photo"
              secondary
              run={async () => {
                const r = await uploadImage("worksays-avatars", user!);
                if (r) {
                  const x = await client!
                    .from("profiles")
                    .update({ avatar_path: r.path })
                    .eq("id", user!);
                  if (x.error) throw x.error;
                  await refresh();
                }
              }}
            />
            <Card>
              <Fields
                fields={[
                  {
                    key: "headline",
                    label: "Headline",
                    value: me?.headline,
                    optional: true,
                  },
                  {
                    key: "about",
                    label: "About your work",
                    value: me?.about ?? "",
                    optional: true,
                    multiline: true,
                  },
                  {
                    key: "username",
                    label: "Username",
                    value: me?.username ?? "",
                    optional: true,
                  },
                ]}
                label="Save profile details"
                onSave={async (v) => {
                  const r = await client!
                    .from("profiles")
                    .update({ ...v, username: v.username || null })
                    .eq("id", user!);
                  if (r.error) throw r.error;
                  await refresh();
                }}
              />
            </Card>
            <Portfolio id={user!} user={user!} />
          </>
        )}
        <Action label="Edit my details" secondary disabled={!me} run={edit} />
        <Text style={styles.title}>Connection requests</Text>
        {connections
          .filter((c) => c.recipient === user && c.status === "pending")
          .map((c) => (
            <View style={styles.card} key={c.id}>
              <Text>
                {people.find((p) => p.id === c.requester)?.display_name ||
                  "WorkSays member"}
              </Text>
              <Button
                label="Accept request"
                disabled={busy}
                onPress={() =>
                  void task(async () => {
                    if (demo)
                      setConnections((v) =>
                        v.map((r) =>
                          r.id === c.id ? { ...r, status: "accepted" } : r,
                        ),
                      );
                    else {
                      const r = await client!
                        .from("connections")
                        .update({ status: "accepted" })
                        .eq("id", c.id);
                      if (r.error) throw r.error;
                      await refresh();
                    }
                  })
                }
              />
            </View>
          ))}
        <Button
          label="Sign out"
          secondary
          onPress={() =>
            void task(async () => {
              if (!demo) {
                const r = await client!.auth.signOut();
                if (r.error) throw r.error;
              }
              setDemo(false);
              setUser(null);
              setPeople([]);
              setPosts([]);
              setConnections([]);
              setPassword("");
              setNeedsSetup(false);
            })
          }
        />
      </View>
    ) : (
      <View style={{ gap: 12 }}>
        <Text style={styles.h1}>
          {screen === "saved" ? "Saved posts" : "Work from your community"}
        </Text>
        <Button
          label="Share a photo or video"
          onPress={() => setScreen("post")}
        />
        {!posts.length && (
          <Text>
            No work posted here yet. Share your first project or find nearby
            workers.
          </Text>
        )}
        {posts
          .filter(
            (p) =>
              screen !== "saved" ||
              savedPosts.data.some((r) => r.post_id === p.id),
          )
          .map((p) => (
            <View key={p.id} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const author = people.find((a) => a.id === p.author_id);
                  if (author) {
                    setSelected(author);
                    setScreen("detail");
                  }
                }}
              >
                <Text style={styles.title}>
                  {people.find((a) => a.id === p.author_id)?.display_name ||
                    "WorkSays member"}
                </Text>
              </Pressable>
              <Text>{p.trade_tag}</Text>
              <WorkMedia post={p} />
              <Text>{p.body}</Text>
              {!demo && (
                <PostActions
                  post={p}
                  user={user!}
                  changed={async () => {
                    await savedPosts.refresh();
                    await refresh();
                  }}
                />
              )}
            </View>
          ))}
        {!demo && <OfficialFeed user={user!} saved={screen === "saved"} />}
      </View>
    );
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.brand}>
            Work<Text style={{ color: "#D7EF83" }}>Says</Text>
          </Text>
          {user && (
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Button
                secondary
                label="Me"
                onPress={() => setScreen("profile")}
              />
              <Button
                secondary
                label="More"
                onPress={() => setScreen("more")}
              />
            </View>
          )}
        </View>
        {user && !demo && (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              paddingVertical: 8,
            }}
          >
            <Button
              secondary
              label="Notifications"
              onPress={() => setScreen("notifications")}
            />
            <Button
              secondary
              label="Refresh"
              disabled={busy}
              onPress={() => void task(refresh)}
            />
          </View>
        )}
        {demo && (
          <Text style={styles.demo}>
            FICTIONAL DEMO — no real uploads or requests
          </Text>
        )}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {!!error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          {!!notice && (
            <Text accessibilityLiveRegion="polite" style={styles.notice}>
              {notice}
            </Text>
          )}
          {busy && <ActivityIndicator />}
          {body}
        </ScrollView>
        {user && !needsSetup && (
          <View style={styles.nav}>
            {[
              ["work", "Home"],
              ["find", "Discover"],
              ["post", "Post"],
              ["network", "Network"],
              ["inbox", "Inbox"],
            ].map(([key, label]) => (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: screen === key }}
                onPress={() => {
                  if (key === "inbox") setMessagePeer(undefined);
                  setScreen(key);
                  setError("");
                }}
                style={styles.navItem}
              >
                <Text style={screen === key ? styles.active : undefined}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F4F6F2" },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: "#112D3B",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { fontSize: 26, fontWeight: "800", color: "white" },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  h1: { fontSize: 25, fontWeight: "700", color: "#162b3f" },
  title: { fontSize: 19, fontWeight: "700" },
  trade: { fontSize: 17, color: "#00549c" },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#d9e2ea",
  },
  label: { fontSize: 16, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#94a7b8",
    borderRadius: 10,
    padding: 12,
    minHeight: 48,
    fontSize: 16,
    backgroundColor: "white",
  },
  button: {
    minHeight: 48,
    backgroundColor: "#08685E",
    borderRadius: 10,
    justifyContent: "center",
    padding: 12,
    alignItems: "center",
  },
  outline: { backgroundColor: "white", borderWidth: 1, borderColor: "#00549c" },
  buttonText: { color: "white", fontSize: 16, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    padding: 12,
    minHeight: 44,
    borderWidth: 1,
    borderColor: "#9ab0c2",
    borderRadius: 12,
  },
  chipSelected: { backgroundColor: "#D7EF83", borderColor: "#00815b" },
  nav: {
    flexDirection: "row",
    backgroundColor: "white",
    borderTopWidth: 1,
    borderColor: "#d9e2ea",
  },
  navItem: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  active: { color: "#00549c", fontWeight: "700" },
  demo: { padding: 8, backgroundColor: "#fff0cf", textAlign: "center" },
  error: { backgroundColor: "#ffeded", padding: 12, color: "#9a2424" },
  notice: { backgroundColor: "#e1f5eb", padding: 12, color: "#125e3b" },
});
